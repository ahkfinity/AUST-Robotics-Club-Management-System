import { Router } from 'express'
import { campaignRecipientController } from '../controllers/campaignRecipientController.js'
import { authenticateReviewer, requirePermission } from '../middleware/authAdapter.js'

const router = Router()

// All campaign recipient operations go through the Shared/Core auth & permission adapter
router.use(authenticateReviewer)

// Campaigns & targeting metadata
router.get('/', requirePermission('adm.campaigns.read'), campaignRecipientController.getCampaigns)
router.get('/target-forms', requirePermission('adm.campaigns.read'), campaignRecipientController.getTargetForms)
router.post('/seed', requirePermission('adm.campaigns.manage'), campaignRecipientController.seedCampaigns)

// Recipients under campaign
router.get('/:id/recipients', requirePermission('adm.campaigns.read'), campaignRecipientController.getRecipients)
router.post('/:id/recipients/generate', requirePermission('adm.campaigns.manage'), campaignRecipientController.generateRecipients)
router.patch('/:id/recipients/:recipientId/status', requirePermission('adm.campaigns.manage'), campaignRecipientController.updateStatus)
router.delete('/:id/recipients/:recipientId', requirePermission('adm.campaigns.manage'), campaignRecipientController.removeRecipient)

export default router
