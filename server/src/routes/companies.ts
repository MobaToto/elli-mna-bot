import express from 'express'
import { companiesController } from '../controllers/companiesController.js'

const router = express.Router()

router.post('/research', async (req, res, next) => {
  try {
    const { query, filters } = req.body
    
    if (!query) {
      return res.status(400).json({ error: 'Suchanfrage ist erforderlich' })
    }

    const companies = await companiesController.researchCompanies(query, filters)
    res.json({ companies })
  } catch (error: any) {
    next(error)
  }
})

export default router

