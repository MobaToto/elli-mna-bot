import express from 'express'
import { investorsController } from '../controllers/investorsController.js'

const router = express.Router()

router.post('/search', async (req, res, next) => {
  try {
    const { targetCompany, criteria } = req.body
    
    if (!targetCompany) {
      return res.status(400).json({ error: 'Zielunternehmen ist erforderlich' })
    }

    const investors = await investorsController.searchInvestors(targetCompany, criteria)
    res.json({ investors })
  } catch (error: any) {
    next(error)
  }
})

export default router

