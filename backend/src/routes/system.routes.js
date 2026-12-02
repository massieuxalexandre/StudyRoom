import { Router } from 'express'
import {
  getRoot,
  getHealth,
  getVersion,
  getInfo,
  triggerBoom
} from '../controllers/system.controller.js'

const router = Router()

router.get('/', getRoot)
router.get('/api', getRoot)
router.get('/health', getHealth)
router.get('/version', getVersion)
router.get('/info', getInfo)
router.get('/boom', triggerBoom)

export default router
