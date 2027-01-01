import prisma, { toNumberOrNull } from '../../../shared-features/backend/database/prisma.js'

function serializeHistory(row) {
  return {
    application_status_history_id: toNumberOrNull(row.applicationStatusHistoryId),
    submission_id: toNumberOrNull(row.submissionId),
    from_status: row.fromStatus,
    to_status: row.toStatus,
    changed_by_user_id: toNumberOrNull(row.changedByUserId),
    reason: row.reason,
    created_at: row.createdAt,
    changed_by_name: row.changedBy?.email ?? (row.changedByUserId ? `User #${row.changedByUserId}` : 'System'),
  }
}

export const applicationStatusHistoryRepository = {
  // 1. Append immutable status transition record (Transactional via Prisma tx client)
  async insertHistory(tx, { submissionId, fromStatus, toStatus, changedByUserId, reason }) {
    const created = await tx.admApplicationStatusHistory.create({
      data: {
        submissionId: BigInt(submissionId),
        fromStatus: fromStatus ?? null,
        toStatus,
        changedByUserId: changedByUserId ? BigInt(changedByUserId) : null,
        reason: reason ?? null,
      },
      include: {
        changedBy: {
          select: { email: true },
        },
      },
    })

    return serializeHistory(created)
  },

  // 2. Fetch full chronological status timeline
  async getHistoryBySubmissionId(submissionId) {
    const rows = await prisma.admApplicationStatusHistory.findMany({
      where: { submissionId: BigInt(submissionId) },
      include: {
        changedBy: {
          select: { email: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    })

    return rows.map(serializeHistory)
  },
}
