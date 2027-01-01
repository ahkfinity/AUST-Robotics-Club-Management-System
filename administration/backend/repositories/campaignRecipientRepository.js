import prisma, { toNumberOrNull } from '../../../shared-features/backend/database/prisma.js'

function serializeCampaign(row) {
  return {
    email_campaign_id: toNumberOrNull(row.emailCampaignId),
    campaign_name: row.campaignName,
    campaign_type: row.campaignType,
    form_id: toNumberOrNull(row.formId),
    status: row.status,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
  }
}

function serializeRecipient(row) {
  let sourceType = 'Manual Entry'
  if (row.submissionId !== null && row.submissionId !== undefined) {
    sourceType = 'Form Submission'
  } else if (row.memberId !== null && row.memberId !== undefined) {
    sourceType = 'Club Member'
  }

  return {
    campaign_recipient_id: toNumberOrNull(row.campaignRecipientId),
    email_campaign_id: toNumberOrNull(row.emailCampaignId),
    user_id: toNumberOrNull(row.userId),
    member_id: toNumberOrNull(row.memberId),
    submission_id: toNumberOrNull(row.submissionId),
    message_id: toNumberOrNull(row.messageId),
    recipient_name: row.recipientName,
    recipient_email: row.recipientEmail,
    status: row.status,
    created_at: row.createdAt,
    updated_at: row.updatedAt,
    source_type: sourceType,
  }
}

export const campaignRecipientRepository = {
  // 1. Fetch campaigns for selection dropdown
  async getCampaigns() {
    const rows = await prisma.admEmailCampaign.findMany({
      select: {
        emailCampaignId: true,
        campaignName: true,
        campaignType: true,
        formId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return rows.map(serializeCampaign)
  },

  // 2. Check campaign exists
  async getCampaignById(campaignId) {
    const row = await prisma.admEmailCampaign.findUnique({
      where: { emailCampaignId: BigInt(campaignId) },
      select: {
        emailCampaignId: true,
        campaignName: true,
        campaignType: true,
        formId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    })

    return row ? serializeCampaign(row) : null
  },

  // 3. Fetch forms available for recipient targeting
  async getTargetForms() {
    const rows = await prisma.admForm.findMany({
      select: {
        formId: true,
        formKey: true,
        formName: true,
        formType: true,
        status: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return rows.map((f) => ({
      form_id: toNumberOrNull(f.formId),
      form_key: f.formKey,
      form_name: f.formName,
      form_type: f.formType,
      status: f.status,
    }))
  },

  // 4. Fetch recipients with filtering and search
  async getRecipientsByCampaign(campaignId, { status, search, limit = 50, offset = 0 }) {
    const where = {
      emailCampaignId: BigInt(campaignId),
    }

    if (status && status !== 'ALL') {
      where.status = status
    }

    if (search && search.trim()) {
      const q = search.trim()
      where.OR = [
        { recipientName: { contains: q, mode: 'insensitive' } },
        { recipientEmail: { contains: q, mode: 'insensitive' } },
      ]
    }

    const rows = await prisma.admEmailCampaignRecipient.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
      skip: Number(offset),
    })

    return rows.map(serializeRecipient)
  },

  // 5. Aggregate Delivery KPI Metrics
  async getCampaignRecipientSummary(campaignId) {
    const grouped = await prisma.admEmailCampaignRecipient.groupBy({
      by: ['status'],
      where: { emailCampaignId: BigInt(campaignId) },
      _count: { _all: true },
    })

    const summary = {
      total: 0,
      pending: 0,
      sent: 0,
      failed: 0,
      bounced: 0,
    }

    for (const item of grouped) {
      const count = item._count._all
      summary.total += count
      if (item.status === 'PENDING') summary.pending = count
      else if (item.status === 'SENT') summary.sent = count
      else if (item.status === 'FAILED') summary.failed = count
      else if (item.status === 'BOUNCED') summary.bounced = count
    }

    return summary
  },

  // 6. Batch Insert with automatic deduplication (uk_adm_campaign_recipient_email)
  async insertRecipientBatch(tx, recipients) {
    if (!recipients || recipients.length === 0) return 0

    // Deduplicate in-memory first by normalized lowercase email
    const seen = new Set()
    const normalized = []
    for (const r of recipients) {
      const email = String(r.recipient_email || '').trim().toLowerCase()
      if (!email || seen.has(email)) continue
      seen.add(email)
      normalized.push({
        emailCampaignId: BigInt(r.email_campaign_id),
        userId: r.user_id ? BigInt(r.user_id) : null,
        memberId: r.member_id ? BigInt(r.member_id) : null,
        submissionId: r.submission_id ? BigInt(r.submission_id) : null,
        recipientName: r.recipient_name ? String(r.recipient_name).trim() : null,
        recipientEmail: email,
        status: 'PENDING',
      })
    }

    if (normalized.length === 0) return 0

    const result = await tx.admEmailCampaignRecipient.createMany({
      data: normalized,
      skipDuplicates: true,
    })

    return result.count
  },

  // 7. Query candidate applicants for targeting (supports formId or formType/formName)
  async findSubmissionsByStatus({ submissionStatus, formId, formType }) {
    const where = {
      status: submissionStatus,
      applicantEmailSnapshot: { not: null },
    }

    if (formId && formId !== 'ALL') {
      const parsedFormId = Number(formId)
      if (!Number.isNaN(parsedFormId)) {
        where.formId = BigInt(parsedFormId)
      }
    } else if (formType && formType !== 'ALL') {
      where.form = {
        OR: [{ formName: formType }, { formType }],
      }
    }

    const rows = await prisma.admFormSubmission.findMany({
      where,
      select: {
        submissionId: true,
        applicantUserId: true,
        applicantNameSnapshot: true,
        applicantEmailSnapshot: true,
      },
    })

    return rows.map((s) => ({
      submission_id: toNumberOrNull(s.submissionId),
      user_id: toNumberOrNull(s.applicantUserId),
      recipient_name: s.applicantNameSnapshot,
      recipient_email: s.applicantEmailSnapshot,
    }))
  },

  // 8. Query club members for targeting
  async findActiveMembers(memberStatus = 'ACTIVE') {
    const rows = await prisma.coreMember.findMany({
      where: {
        status: memberStatus || 'ACTIVE',
        primaryEmail: { not: null },
      },
      select: {
        memberId: true,
        userId: true,
        memberName: true,
        primaryEmail: true,
      },
    })

    return rows.map((m) => ({
      member_id: toNumberOrNull(m.memberId),
      user_id: toNumberOrNull(m.userId),
      recipient_name: m.memberName,
      recipient_email: m.primaryEmail,
    }))
  },

  // 9. Update recipient status (only links numeric message_id referencing infra_email_messages)
  async updateStatus(campaignId, recipientId, { status, messageId }) {
    const existing = await prisma.admEmailCampaignRecipient.findFirst({
      where: {
        campaignRecipientId: BigInt(recipientId),
        emailCampaignId: BigInt(campaignId),
      },
      select: { campaignRecipientId: true, messageId: true },
    })

    if (!existing) return null

    const data = {
      status,
      updatedAt: new Date(),
    }

    if (messageId !== undefined && messageId !== null) {
      data.messageId = BigInt(messageId)
    }

    const updated = await prisma.admEmailCampaignRecipient.update({
      where: { campaignRecipientId: existing.campaignRecipientId },
      data,
    })

    return serializeRecipient(updated)
  },

  // 10. Delete recipient from campaign
  async deleteRecipient(campaignId, recipientId) {
    const result = await prisma.admEmailCampaignRecipient.deleteMany({
      where: {
        campaignRecipientId: BigInt(recipientId),
        emailCampaignId: BigInt(campaignId),
      },
    })

    return result.count > 0
  },
}
