import { Router } from 'express'
import { pool } from '../../db/pool.js'
import { authenticate } from '../../middleware/auth.js'
import { getSchool } from '../../services/catalog.js'
import { asyncRoute } from '../../utils/http.js'
import { positiveId } from '../../utils/validation.js'

const router = Router()
router.use('/api/schools', authenticate)

router.get('/api/schools', asyncRoute(async (_req, res) => {
  const [schools] = await pool.execute('SELECT * FROM schools ORDER BY schoolId')
  res.json(schools)
}))

router.get('/api/schools/:schoolId/buildings', asyncRoute(async (req, res) => {
  const schoolId = positiveId(req.params.schoolId, 'schoolId')
  await getSchool(schoolId)
  const [buildings] = await pool.execute('SELECT * FROM buildings WHERE schoolId = ? ORDER BY buildingId', [schoolId])
  res.json(buildings)
}))

export default router
