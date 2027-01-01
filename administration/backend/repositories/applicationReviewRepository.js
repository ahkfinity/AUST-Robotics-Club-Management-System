import prisma, { toNumberOrNull } from '../../../shared-features/backend/database/prisma.js'

function buildSubmissionWhere({ status, formId, search }) {
  const where = {}

  if (status && status !== 'ALL') {
    where.status = status
  }

  if (formId && formId !== 'ALL') {
    const parsedFormId = Number(formId)
    if (!Number.isNaN(parsedFormId)) {
      where.formId = BigInt(parsedFormId)
    }
  }

  if (search && search.trim()) {
    const q = search.trim()
    where.OR = [
      { applicantNameSnapshot: { contains: q, mode: 'insensitive' } },
      { applicantEmailSnapshot: { contains: q, mode: 'insensitive' } },
      { submissionNumber: { contains: q, mode: 'insensitive' } },
    ]
  }

  return where
}

function serializeSubmission(row) {
  return {
    submission_id: toNumberOrNull(row.submissionId),
    form_id: toNumberOrNull(row.formId),
    submission_number: row.submissionNumber,
    applicant_name_snapshot: row.applicantNameSnapshot,
    applicant_email_snapshot: row.applicantEmailSnapshot,
    status: row.status,
    submitted_at: row.submittedAt,
    reviewed_at: row.reviewedAt,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
    form_name: row.form?.formName ?? null,
  }
}

function serializeReview(row) {
  return {
    application_review_id: toNumberOrNull(row.applicationReviewId),
    submission_id: toNumberOrNull(row.submissionId),
    reviewer_user_id: toNumberOrNull(row.reviewerUserId),
    selection_status: row.selectionStatus,
    remarks: row.remarks,
    reviewed_at: row.reviewedAt,
    created_at: row.createdAt,
    reviewer_name: row.reviewer?.email ?? `Reviewer #${row.reviewerUserId}`,
  }
}

export const applicationReviewRepository = {
  // 1. Fetch review queue with optional filters & search
  async getQueue({ status, formId, search, limit = 50, offset = 0 }) {
    const rows = await prisma.admFormSubmission.findMany({
      where: buildSubmissionWhere({ status, formId, search }),
      include: {
        form: {
          select: { formName: true },
        },
      },
      orderBy: [
        { submittedAt: { sort: 'desc', nulls: 'last' } },
        { createdAt: 'desc' },
      ],
      take: Number(limit),
      skip: Number(offset),
    })

    return rows.map(serializeSubmission)
  },

  // 2. Count total submissions matching filter
  async getQueueCount({ status, formId, search }) {
    return prisma.admFormSubmission.count({
      where: buildSubmissionWhere({ status, formId, search }),
    })
  },

  // 3. Aggregate status metrics across queue (optionally scoped to a form)
  async getQueueMetrics({ formId } = {}) {
    const where = {}
    if (formId && formId !== 'ALL') {
      const parsedFormId = Number(formId)
      if (!Number.isNaN(parsedFormId)) {
        where.formId = BigInt(parsedFormId)
      }
    }

    const grouped = await prisma.admFormSubmission.groupBy({
      by: ['status'],
      where,
      _count: { _all: true },
    })

    const metrics = {
      total: 0,
      submitted: 0,
      underReview: 0,
      shortlisted: 0,
      selected: 0,
      rejected: 0,
      withdrawn: 0,
    }

    for (const item of grouped) {
      const count = item._count._all
      metrics.total += count
      if (item.status === 'SUBMITTED') metrics.submitted = count
      else if (item.status === 'UNDER_REVIEW') metrics.underReview = count
      else if (item.status === 'SHORTLISTED') metrics.shortlisted = count
      else if (item.status === 'SELECTED') metrics.selected = count
      else if (item.status === 'REJECTED') metrics.rejected = count
      else if (item.status === 'WITHDRAWN') metrics.withdrawn = count
    }

    return metrics
  },

  // 4. Fetch available forms for filter dropdown
  async getForms() {
    const forms = await prisma.admForm.findMany({
      select: {
        formId: true,
        formKey: true,
        formName: true,
        formType: true,
        status: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return forms.map((f) => ({
      form_id: toNumberOrNull(f.formId),
      form_key: f.formKey,
      form_name: f.formName,
      form_type: f.formType,
      status: f.status,
    }))
  },

  // 5. Get single submission with form metadata
  async getSubmissionById(submissionId) {
    const row = await prisma.admFormSubmission.findUnique({
      where: { submissionId: BigInt(submissionId) },
      include: {
        form: {
          select: { formName: true },
        },
      },
    })

    return row ? serializeSubmission(row) : null
  },

  // 6. Fetch dynamic answers submitted for an application
  async getAnswersBySubmissionId(submissionId) {
    const rows = await prisma.admFormAnswer.findMany({
      where: { submissionId: BigInt(submissionId) },
      orderBy: { answerId: 'asc' },
    })

    return rows.map((a) => ({
      answer_id: toNumberOrNull(a.answerId),
      field_id: toNumberOrNull(a.fieldId),
      field_label: a.fieldLabelSnapshot,
      value:
        a.valueText ??
        (a.valueNumber !== null && a.valueNumber !== undefined ? a.valueNumber.toString() : null) ??
        (a.valueDate ? a.valueDate.toISOString().split('T')[0] : null) ??
        (a.valueJson !== null && a.valueJson !== undefined ? JSON.stringify(a.valueJson) : null) ??
        '',
    }))
  },

  // 7. Fetch all historical review entries
  async getReviewsBySubmissionId(submissionId) {
    const rows = await prisma.admApplicationReview.findMany({
      where: { submissionId: BigInt(submissionId) },
      include: {
        reviewer: {
          select: { email: true },
        },
      },
      orderBy: { reviewedAt: 'desc' },
    })

    return rows.map(serializeReview)
  },

  // 8. Insert review entry (Transactional via Prisma tx client)
  async insertReview(tx, { submissionId, reviewerUserId, selectionStatus, remarks }) {
    const created = await tx.admApplicationReview.create({
      data: {
        submissionId: BigInt(submissionId),
        reviewerUserId: BigInt(reviewerUserId),
        selectionStatus,
        remarks,
        reviewedAt: new Date(),
      },
      include: {
        reviewer: {
          select: { email: true },
        },
      },
    })

    return serializeReview(created)
  },

  // 9. Update status on the submission row (Transactional via Prisma tx client)
  async updateSubmissionStatus(tx, submissionId, newStatus) {
    const now = new Date()
    const updated = await tx.admFormSubmission.update({
      where: { submissionId: BigInt(submissionId) },
      data: {
        status: newStatus,
        reviewedAt: now,
        updatedAt: now,
      },
      include: {
        form: {
          select: { formName: true },
        },
      },
    })

    return serializeSubmission(updated)
  },
}
