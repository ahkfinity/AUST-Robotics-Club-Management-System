import { Router } from 'express'
import applicationReviewRoutes from './applicationReviewRoutes.js'
import campaignRecipientRoutes from './campaignRecipientRoutes.js'

const adminRouter = Router()

// Task 3: Applications & Reviews
adminRouter.use('/applications', applicationReviewRoutes)

// Task 7b: Bulk Email Campaigns & Recipients
adminRouter.use('/campaigns', campaignRecipientRoutes)

export default adminRouter