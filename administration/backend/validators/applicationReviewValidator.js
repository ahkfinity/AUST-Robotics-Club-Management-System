const VALID_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'SELECTED', 'REJECTED', 'WITHDRAWN']

export const applicationReviewValidator = {
  validateReviewInput(data) {
    const errors = []

    if (!data.selectionStatus || !VALID_STATUSES.includes(data.selectionStatus)) {
      errors.push(`selectionStatus must be one of: ${VALID_STATUSES.join(', ')}`)
    }

    if (!data.remarks || typeof data.remarks !== 'string' || data.remarks.trim().length === 0) {
      errors.push('remarks are required and cannot be empty')
    }

    if (data.reason && data.reason.length > 500) {
      errors.push('reason must not exceed 500 characters')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}