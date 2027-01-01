import apiClient from '../../../shared-features/frontend/services/apiClient.js'

export const applicationReviewService = {
  async getQueue(params = {}) {
    const query = new URLSearchParams()
    if (params.status && params.status !== 'ALL') query.append('status', params.status)
    if (params.formId && params.formId !== 'ALL') query.append('formId', params.formId)
    if (params.search && params.search.trim()) query.append('search', params.search.trim())

    const qs = query.toString()
    const res = await apiClient.get(`/administration/applications/queue${qs ? `?${qs}` : ''}`)
    return res || { applications: [], total: 0, metrics: null }
  },

  async getForms() {
    const res = await apiClient.get('/administration/applications/forms')
    return res?.forms || []
  },

  async getDetail(submissionId) {
    const res = await apiClient.get(`/administration/applications/${submissionId}`)
    return res?.application || null
  },

  async submitReview(submissionId, { selectionStatus, remarks, reason }) {
    return apiClient.post(`/administration/applications/${submissionId}/review`, {
      selectionStatus,
      remarks,
      reason,
    })
  },

  async seedIfEmpty() {
    return apiClient.post('/administration/applications/seed', {})
  },
}
