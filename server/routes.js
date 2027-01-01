import { Router } from 'express'
import adminRouter from '../administration/backend/routes/index.js'

const router = Router()

router.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

// Mount Administration module routes
router.use('/administration', adminRouter)

export default router