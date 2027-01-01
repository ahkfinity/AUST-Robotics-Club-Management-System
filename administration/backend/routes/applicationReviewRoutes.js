import { Router } from 'express'
import { applicationReviewController } from '../controllers/applicationReviewController.js'
import { authenticateReviewer, requirePermission } from '../middleware/authAdapter.js'

const router = Router()

// All review operations go through the Shared/Core auth & permission adapter
router.use(authenticateReviewer)

// Routes with permission hooks
router.get('/queue', requirePermission('adm.applications.read'), applicationReviewController.getQueue)
router.get('/forms', requirePermission('adm.applications.read'), applicationReviewController.getForms)
router.post('/seed', requirePermission('adm.applications.review'), applicationReviewController.seedData)
router.get('/:id', requirePermission('adm.applications.read'), applicationReviewController.getDetail)
router.post('/:id/review', requirePermission('adm.applications.review'), applicationReviewController.submitReview)

export default router
