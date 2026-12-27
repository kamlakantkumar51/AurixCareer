import express from 'express'
import { protect, authorize } from '../middleware/auth.js'
import {
  getPracticeState,
  upsertProblemProgress,
  markProblemRevised,
  createCustomProblem,
  updateCustomProblem,
  deleteCustomProblem,
  completeDailyChallenge,
  upsertTopicBookmark,
  logPracticeActivity,
} from '../controllers/practiceController.js'

const router = express.Router()

router.use(protect, authorize('STUDENT'))

router.get('/state', getPracticeState)
router.put('/problems/:problemId', upsertProblemProgress)
router.post('/problems/:problemId/revise', markProblemRevised)
router.post('/custom', createCustomProblem)
router.patch('/custom/:id', updateCustomProblem)
router.delete('/custom/:id', deleteCustomProblem)
router.post('/daily/complete', completeDailyChallenge)
router.put('/bookmarks', upsertTopicBookmark)
router.post('/activity', logPracticeActivity)

export default router
