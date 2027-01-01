import { applicationReviewService } from '../services/applicationReviewService.js'
import { applicationReviewValidator } from '../validators/applicationReviewValidator.js'

export const applicationReviewController = {
  // GET /api/administration/applications/queue
  async getQueue(req, res) {
    try {
      const { status, formId, search, page = 1, limit = 50 } = req.query
      const pageNum = Math.max(1, Number(page) || 1)
      const limitNum = Math.min(200, Math.max(1, Number(limit) || 50))
      const offset = (pageNum - 1) * limitNum

      const result = await applicationReviewService.getReviewQueue({
        status,
        formId,
        search,
        limit: limitNum,
        offset,
      })

      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[ApplicationReviewController.getQueue]:', err)
      res.status(500).json({ success: false, error: err.message })
    }
  },

  // GET /api/administration/applications/forms
  async getForms(req, res) {
    try {
      const result = await applicationReviewService.getForms()
      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[ApplicationReviewController.getForms]:', err)
      res.status(500).json({ success: false, error: err.message })
    }
  },

  // GET /api/administration/applications/:id
  async getDetail(req, res) {
    try {
      const submissionId = Number(req.params.id)
      if (!Number.isInteger(submissionId) || submissionId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid submission ID' })
      }

      const application = await applicationReviewService.getApplicationDetail(submissionId)
      res.json({ success: true, application })
    } catch (err) {
      console.error('[ApplicationReviewController.getDetail]:', err)
      const statusCode = err.statusCode || 500
      res.status(statusCode).json({ success: false, error: err.message })
    }
  },

  // POST /api/administration/applications/:id/review
  async submitReview(req, res) {
    try {
      const submissionId = Number(req.params.id)
      if (!Number.isInteger(submissionId) || submissionId <= 0) {
        return res.status(400).json({ success: false, error: 'Invalid submission ID' })
      }

      const validation = applicationReviewValidator.validateReviewInput(req.body)
      if (!validation.isValid) {
        return res.status(400).json({ success: false, errors: validation.errors })
      }

      const result = await applicationReviewService.recordReviewAndTransition({
        submissionId,
        reviewerUserId: req.reviewerUserId,
        selectionStatus: req.body.selectionStatus,
        remarks: req.body.remarks.trim(),
        reason: req.body.reason?.trim() || undefined,
      })

      res.status(201).json({
        success: true,
        message: 'Review and status transition recorded successfully',
        ...result,
      })
    } catch (err) {
      console.error('[ApplicationReviewController.submitReview]:', err)
      const statusCode = err.statusCode || 500
      res.status(statusCode).json({ success: false, error: err.message })
    }
  },

  // POST /api/administration/applications/seed (Dev utility)
  async seedData(req, res) {
    try {
      const result = await applicationReviewService.seedSampleDataIfEmpty()
      res.json({ success: true, ...result })
    } catch (err) {
      console.error('[ApplicationReviewController.seedData]:', err)
      res.status(500).json({ success: false, error: err.message })
    }
  },
}
