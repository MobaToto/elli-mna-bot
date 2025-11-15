import express from 'express'
import { chatController } from '../controllers/chatController.js'

const router = express.Router()

router.post('/', async (req, res, next) => {
  try {
    const { message, context } = req.body
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Nachricht ist erforderlich' })
    }

    const response = await chatController.handleMessage(message, context)
    res.json({ response })
  } catch (error: any) {
    next(error)
  }
})

export default router

