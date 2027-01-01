import prisma from '../../../shared-features/backend/database/prisma.js'
import { campaignRecipientRepository } from '../repositories/campaignRecipientRepository.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const campaignRecipientService = {
  async getCampaigns() {
    const campaigns = await campaignRecipientRepository.getCampaigns()
    return { campaigns }
  },

  async getTargetForms() {
    const forms = await campaignRecipientRepository.getTargetForms()
    return { forms }
  },

  async getRecipients(campaignId, filters) {
    const campaign = await campaignRecipientRepository.getCampaignById(campaignId)
    if (!campaign) {
      const error = new Error(`Campaign #${campaignId} not found`)
      error.statusCode = 404
      throw error
    }

    const [recipients, summary] = await Promise.all([
      campaignRecipientRepository.getRecipientsByCampaign(campaignId, filters),
      campaignRecipientRepository.getCampaignRecipientSummary(campaignId),
    ])
    return { recipients, summary, total: summary.total }
  },

  // Generates individual campaign-recipient records based on target criteria
  async generateRecipients(campaignId, targetPayload) {
    const campaign = await campaignRecipientRepository.getCampaignById(campaignId)
    if (!campaign) {
      const error = new Error(`Campaign #${campaignId} not found`)
      error.statusCode = 404
      throw error
    }

    return prisma.$transaction(async (tx) => {
      let candidateList = []

      if (targetPayload.source === 'SUBMISSIONS') {
        const rows = await campaignRecipientRepository.findSubmissionsByStatus({
          submissionStatus: targetPayload.submissionStatus,
          formId: targetPayload.formId,
          formType: targetPayload.formType,
        })
        candidateList = rows.map((r) => ({
          email_campaign_id: Number(campaignId),
          user_id: r.user_id,
          submission_id: r.submission_id,
          member_id: null,
          recipient_name: r.recipient_name,
          recipient_email: r.recipient_email,
        }))
      } else if (targetPayload.source === 'MEMBERS') {
        const rows = await campaignRecipientRepository.findActiveMembers(
          targetPayload.memberStatus || 'ACTIVE'
        )
        candidateList = rows.map((r) => ({
          email_campaign_id: Number(campaignId),
          user_id: r.user_id,
          submission_id: null,
          member_id: r.member_id,
          recipient_name: r.recipient_name,
          recipient_email: r.recipient_email,
        }))
      } else if (targetPayload.source === 'MANUAL') {
        candidateList = targetPayload.recipients
          .filter((r) => r?.email && EMAIL_REGEX.test(String(r.email).trim()))
          .map((r) => ({
            email_campaign_id: Number(campaignId),
            user_id: null,
            submission_id: null,
            member_id: null,
            recipient_name: r.name || null,
            recipient_email: String(r.email).trim().toLowerCase(),
          }))
      }

      // Batch insert with automatic deduplication (uk_adm_campaign_recipient_email)
      const addedCount = await campaignRecipientRepository.insertRecipientBatch(tx, candidateList)

      return {
        success: true,
        addedCount,
        candidatesEvaluated: candidateList.length,
        skippedDuplicates: Math.max(0, candidateList.length - addedCount),
      }
    })
  },

  async updateRecipientStatus(campaignId, recipientId, status, messageId = null) {
    // IMPORTANT: message_id is a BIGINT FK referencing infra_email_messages(message_id).
    // Only link a real numeric message_id when provided by Shared/Core email delivery.
    let validMessageId = null
    if (messageId !== null && messageId !== undefined && messageId !== '') {
      const parsed = Number(messageId)
      if (!Number.isInteger(parsed) || parsed <= 0) {
        const error = new Error('messageId must be a valid positive integer')
        error.statusCode = 400
        throw error
      }
      const messageExists = await prisma.infraEmailMessage.findUnique({
        where: { messageId: BigInt(parsed) },
        select: { messageId: true },
      })
      if (!messageExists) {
        const error = new Error(`Email message #${parsed} not found in infra_email_messages`)
        error.statusCode = 404
        throw error
      }
      validMessageId = parsed
    }

    const updated = await campaignRecipientRepository.updateStatus(campaignId, recipientId, {
      status,
      messageId: validMessageId,
    })

    if (!updated) {
      const error = new Error(`Recipient #${recipientId} not found in campaign #${campaignId}`)
      error.statusCode = 404
      throw error
    }

    return { success: true, updated }
  },

  async removeRecipient(campaignId, recipientId) {
    const deleted = await campaignRecipientRepository.deleteRecipient(campaignId, recipientId)
    if (!deleted) {
      const error = new Error(`Recipient #${recipientId} not found in campaign #${campaignId}`)
      error.statusCode = 404
      throw error
    }
    return { success: true }
  },

  // Dev Seeder: Creates sample campaigns if table is currently empty
  async seedCampaignsIfEmpty() {
    const count = await prisma.admEmailCampaign.count()
    if (count > 0) {
      return { seeded: false, message: 'Campaigns already exist' }
    }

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

    await prisma.admEmailCampaign.createMany({
      data: [
        {
          campaignName: 'General Recruitment 2026 — Round 1 Selection Notice',
          campaignType: 'SELECTION',
          createdByUserId: user.userId,
          status: 'ACTIVE',
        },
        {
          campaignName: 'Autonomous Robotics Workshop — Reminder & Kit Info',
          campaignType: 'REMINDER',
          createdByUserId: user.userId,
          status: 'DRAFT',
        },
        {
          campaignName: 'Executive Panel Bootcamp Onboarding',
          campaignType: 'NOTICE',
          createdByUserId: user.userId,
          status: 'ACTIVE',
        },
      ],
    })

    return { seeded: true, message: 'Sample campaigns created successfully.' }
  },
}
