const ALLOWED_STATUSES = ['PENDING', 'SENT', 'FAILED', 'BOUNCED']
const ALLOWED_SOURCES = ['SUBMISSIONS', 'MEMBERS', 'MANUAL']
const ALLOWED_SUBMISSION_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'SELECTED',
  'REJECTED',
  'WITHDRAWN',
]

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const campaignRecipientValidator = {
  validateStatus(status) {
    if (!status || !ALLOWED_STATUSES.includes(status)) {
      return {
        isValid: false,
        error: `Status must be one of: ${ALLOWED_STATUSES.join(', ')}`,
      }
    }
    return { isValid: true }
  },

  validateMessageId(messageId) {
    if (messageId === undefined || messageId === null || messageId === '') {
      return { isValid: true }
    }
    const parsed = Number(messageId)
    if (!Number.isInteger(parsed) || parsed <= 0) {
      return {
        isValid: false,
        error: 'messageId must be a valid positive integer referencing infra_email_messages',
      }
    }
    return { isValid: true }
  },

  validateTargetPayload(payload = {}) {
    const errors = []

    if (!payload.source || !ALLOWED_SOURCES.includes(payload.source)) {
      errors.push(`Target source must be one of: ${ALLOWED_SOURCES.join(', ')}`)
    }

    if (payload.source === 'SUBMISSIONS') {
      if (
        !payload.submissionStatus ||
        !ALLOWED_SUBMISSION_STATUSES.includes(payload.submissionStatus)
      ) {
        errors.push(
          `submissionStatus must be one of: ${ALLOWED_SUBMISSION_STATUSES.join(', ')}`
        )
      }
    }

    if (payload.source === 'MANUAL') {
      if (!Array.isArray(payload.recipients) || payload.recipients.length === 0) {
        errors.push('At least one recipient email must be provided for manual addition')
      } else {
        const validCount = payload.recipients.filter(
          (r) => r?.email && EMAIL_REGEX.test(String(r.email).trim())
        ).length
        if (validCount === 0) {
          errors.push('No valid email addresses provided in recipients list')
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    }
  },
}
