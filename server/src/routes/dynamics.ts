import express from 'express'
import { dynamicsController } from '../controllers/dynamicsController.js'

const router = express.Router()

router.post('/initialize', dynamicsController.initialize)
router.get('/test', dynamicsController.testConnection)

export default router

