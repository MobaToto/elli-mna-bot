import express from 'express'
import { crmController } from '../controllers/crmController.js'

const router = express.Router()

router.post('/enrich', async (req, res, next) => {
  try {
    const { data } = req.body
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: 'Daten-Array ist erforderlich' })
    }

    const result = await crmController.enrichCRM(data)
    res.json({ result })
  } catch (error: any) {
    next(error)
  }
})

export default router

