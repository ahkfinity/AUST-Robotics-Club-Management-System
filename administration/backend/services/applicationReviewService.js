import prisma from '../../../shared-features/backend/database/prisma.js'
import { applicationReviewRepository } from '../repositories/applicationReviewRepository.js'
import { applicationStatusHistoryRepository } from '../repositories/applicationStatusHistoryRepository.js'

export const applicationReviewService = {
  // Fetch queue with total count and unfiltered status metrics
  async getReviewQueue(filters) {
    const [applications, total, metrics] = await Promise.all([
      applicationReviewRepository.getQueue(filters),
      applicationReviewRepository.getQueueCount(filters),
      applicationReviewRepository.getQueueMetrics({ formId: filters.formId }),
    ])
    return { applications, total, metrics }
  },

  // Fetch forms list for UI filter dropdown
  async getForms() {
    const forms = await applicationReviewRepository.getForms()
    return { forms }
  },

  // Fetch full application detail with dynamic answers, reviews, and status timeline
  async getApplicationDetail(submissionId) {
    const submission = await applicationReviewRepository.getSubmissionById(submissionId)
    if (!submission) {
      const error = new Error(`Submission #${submissionId} not found`)
      error.statusCode = 404
      throw error
    }

    const [answers, reviews, history] = await Promise.all([
      applicationReviewRepository.getAnswersBySubmissionId(submissionId),
      applicationReviewRepository.getReviewsBySubmissionId(submissionId),
      applicationStatusHistoryRepository.getHistoryBySubmissionId(submissionId),
    ])

    return {
      ...submission,
      answers,
      reviews,
      history,
    }
  },

  // Record reviewer decision & atomically append immutable status history via Prisma transaction
  async recordReviewAndTransition({ submissionId, reviewerUserId, selectionStatus, remarks, reason }) {
    return prisma.$transaction(async (tx) => {
      // 1. Read current submission status inside transaction
      const current = await tx.admFormSubmission.findUnique({
        where: { submissionId: BigInt(submissionId) },
        select: { status: true },
      })

      if (!current) {
        const error = new Error(`Submission #${submissionId} not found`)
        error.statusCode = 404
        throw error
      }

      const fromStatus = current.status

      // 2. Insert new review record into adm_application_reviews (append-only)
      const reviewRecord = await applicationReviewRepository.insertReview(tx, {
        submissionId,
        reviewerUserId,
        selectionStatus,
        remarks,
      })

      // 3. Update adm_form_submissions current status + reviewed_at
      const updatedSubmission = await applicationReviewRepository.updateSubmissionStatus(
        tx,
        submissionId,
        selectionStatus
      )

      // 4. Append immutable row to adm_application_status_history (NEVER OVERWRITTEN)
      const historyRecord = await applicationStatusHistoryRepository.insertHistory(tx, {
        submissionId,
        fromStatus,
        toStatus: selectionStatus,
        changedByUserId: reviewerUserId,
        reason: reason || remarks || `Status changed to ${selectionStatus}`,
      })

      return {
        success: true,
        submission: updatedSubmission,
        review: reviewRecord,
        history: historyRecord,
      }
    })
  },

  // Optional Seeder helper: Generates sample applications if database is empty
  async seedSampleDataIfEmpty() {
    const count = await prisma.admFormSubmission.count()
    if (count > 0) {
      return { seeded: false, message: 'Data already exists.' }
    }

    // 1. Ensure an owner user exists in core_users
    let user = await prisma.coreUser.findFirst({
      select: { userId: true },
      orderBy: { userId: 'asc' },
    })

    if (!user) {
      user = await prisma.coreUser.create({
        data: {
          email: 'reviewer@austrc.edu',
          authProvider: 'LOCAL',
          status: 'ACTIVE',
        },
        select: { userId: true },
      })
    }

    // 2. Ensure a sample form exists
    const form = await prisma.admForm.upsert({
      where: { formKey: 'recruitment-autumn-2026' },
      update: { formName: 'General Member Recruitment (Autumn 2026)' },
      create: {
        formKey: 'recruitment-autumn-2026',
        formName: 'General Member Recruitment (Autumn 2026)',
        formType: 'RECRUITMENT',
        ownerUserId: user.userId,
        status: 'ACTIVE',
      },
      select: { formId: true },
    })

    // 3. Insert 3 sample submissions + initial immutable status history
    const sampleData = [
      { num: 'SUB-2026-001', name: 'Tanvir Hossain', email: 'tanvir.aust@gmail.com', status: 'SUBMITTED' },
      { num: 'SUB-2026-002', name: 'Nusrat Jahan', email: 'nusrat.jahan@aust.edu', status: 'UNDER_REVIEW' },
      { num: 'SUB-2026-003', name: 'Abrar Chowdhury', email: 'abrar.chowdhury@aust.edu', status: 'SHORTLISTED' },
    ]

    for (const item of sampleData) {
      const sub = await prisma.admFormSubmission.create({
        data: {
          formId: form.formId,
          submissionNumber: item.num,
          applicantNameSnapshot: item.name,
          applicantEmailSnapshot: item.email,
          status: item.status,
          submittedAt: new Date(),
        },
        select: { submissionId: true },
      })

      await prisma.admApplicationStatusHistory.create({
        data: {
          submissionId: sub.submissionId,
          fromStatus: 'DRAFT',
          toStatus: item.status,
          reason: 'Initial application submitted',
        },
      })
    }

    return { seeded: true, message: 'Sample applications seeded successfully.' }
  },
}
