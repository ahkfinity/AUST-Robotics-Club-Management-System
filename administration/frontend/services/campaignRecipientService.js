import apiClient from '../../../shared-features/frontend/services/apiClient.js'

export const campaignRecipientService = {
  // Fetch campaigns for campaign selector dropdown
  async getCampaigns() {
    const res = await apiClient.get('/administration/campaigns')
    return res || { campaigns: [] }
  },

  // Fetch forms for recipient targeting dropdown
  async getTargetForms() {
    const res = await apiClient.get('/administration/campaigns/target-forms')
    return res?.forms || []
  },

  // Fetch recipients for a specific campaign with filtering & search
  async getRecipients(campaignId, params = {}) {
    const query = new URLSearchParams()
    if (params.status && params.status !== 'ALL') query.append('status', params.status)
    if (params.search && params.search.trim()) query.append('search', params.search.trim())
    if (params.page) query.append('page', String(params.page))
    if (params.limit) query.append('limit', String(params.limit))

    const qs = query.toString()
    const res = await apiClient.get(
      `/administration/campaigns/${campaignId}/recipients${qs ? `?${qs}` : ''}`
    )
    return res || { recipients: [], total: 0, summary: {} }
  },

  // Build recipients list from a target source
  async addRecipientsFromTarget(campaignId, targetPayload) {
    return apiClient.post(
      `/administration/campaigns/${campaignId}/recipients/generate`,
      targetPayload
    )
  },

  // Update recipient status (PENDING, SENT, FAILED, BOUNCED)
  async updateRecipientStatus(campaignId, recipientId, status, messageId = null) {
    const body = { status }
    if (messageId !== null && messageId !== undefined && messageId !== '') {
      body.messageId = Number(messageId)
    }
    return apiClient.patch(
      `/administration/campaigns/${campaignId}/recipients/${recipientId}/status`,
      body
    )
  },

  // Remove a recipient from campaign
  async removeRecipient(campaignId, recipientId) {
    return apiClient.delete(
      `/administration/campaigns/${campaignId}/recipients/${recipientId}`
    )
  },

  // Optional dev seed
  async seedIfEmpty() {
    return apiClient.post('/administration/campaigns/seed', {})
  },
}
