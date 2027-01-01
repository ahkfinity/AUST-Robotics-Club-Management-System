import { campaignRecipientService } from '../services/campaignRecipientService.js'
import { campaignRecipientValidator } from '../validators/campaignRecipientValidator.js'

export const campaignRecipientController = {
  // GET /api/administration/campaigns
  async getCampaigns(req, res) {
    try {
      const result = await campaignRecipientService.getCampaigns()
      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[campaignRecipientController.getCampaigns]:', err)
      res.status(err.statusCode || 500).json({ success: false, error: err.message })
    }
  },

  // GET /api/administration/campaigns/target-forms
  async getTargetForms(req, res) {
    try {
      const result = await campaignRecipientService.getTargetForms()
      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[campaignRecipientController.getTargetForms]:', err)
      res.status(err.statusCode || 500).json({ success: false, error: err.message })
    }
  },

  // GET /api/administration/campaigns/:id/recipients
  async getRecipients(req, res) {
    try {
      const campaignId = Number(req.params.id)
      if (!Number.isInteger(campaignId) || campaignId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid campaign ID' })
      }

      const { status, search, page = 1, limit = 50 } = req.query
      const pageNum = Math.max(1, Number(page) || 1)
      const limitNum = Math.min(200, Math.max(1, Number(limit) || 50))
      const offset = (pageNum - 1) * limitNum

      const result = await campaignRecipientService.getRecipients(campaignId, {
        status,
        search,
        limit: limitNum,
        offset,
      })

      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[campaignRecipientController.getRecipients]:', err)
      res.status(err.statusCode || 500).json({ success: false, error: err.message })
    }
  },

  // POST /api/administration/campaigns/:id/recipients/generate
  async generateRecipients(req, res) {
    try {
      const campaignId = Number(req.params.id)
      if (!Number.isInteger(campaignId) || campaignId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid campaign ID' })
      }

      const validation = campaignRecipientValidator.validateTargetPayload(req.body)
      if (!validation.isValid) {
        return res.status(400).json({ success: false, errors: validation.errors })
      }

      const result = await campaignRecipientService.generateRecipients(campaignId, req.body)
      res.status(201).json({ success: true, ...result })
    } catch (err) {
      console.error('[campaignRecipientController.generateRecipients]:', err)
      res.status(err.statusCode || 500).json({ success: false, error: err.message })
    }
  },

  // PATCH /api/administration/campaigns/:id/recipients/:recipientId/status
  async updateStatus(req, res) {
    try {
      const campaignId = Number(req.params.id)
      const recipientId = Number(req.params.recipientId)
      if (!Number.isInteger(campaignId) || campaignId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid campaign ID' })
      }
      if (!Number.isInteger(recipientId) || recipientId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid recipient ID' })
      }

      const { status, messageId } = req.body

      const statusValidation = campaignRecipientValidator.validateStatus(status)
      if (!statusValidation.isValid) {
        return res.status(400).json({ success: false, error: statusValidation.error })
      }

      const msgValidation = campaignRecipientValidator.validateMessageId(messageId)
      if (!msgValidation.isValid) {
        return res.status(400).json({ success: false, error: msgValidation.error })
      }

      const result = await campaignRecipientService.updateRecipientStatus(
        campaignId,
        recipientId,
        status,
        messageId
      )
      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[campaignRecipientController.updateStatus]:', err)
      res.status(err.statusCode || 500).json({ success: false, error: err.message })
    }
  },

  // DELETE /api/administration/campaigns/:id/recipients/:recipientId
  async removeRecipient(req, res) {
    try {
      const campaignId = Number(req.params.id)
      const recipientId = Number(req.params.recipientId)
      if (!Number.isInteger(campaignId) || campaignId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid campaign ID' })
      }
      if (!Number.isInteger(recipientId) || recipientId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid recipient ID' })
      }

      const result = await campaignRecipientService.removeRecipient(campaignId, recipientId)
      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[campaignRecipientController.removeRecipient]:', err)
      res.status(err.statusCode || 500).json({ success: false, error: err.message })
    }
  },

  // POST /api/administration/campaigns/seed
  async seedCampaigns(req, res) {
    try {
      const result = await campaignRecipientService.seedCampaignsIfEmpty()
      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[campaignRecipientController.seedCampaigns]:', err)
      res.status(err.statusCode || 500).json({ success: false, error: err.message })
    }
  },
}
