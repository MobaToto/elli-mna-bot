import express from 'express'
import { secretsManager } from '../services/secretsManager.js'

const router = express.Router()

/**
 * GET /api/secrets/status
 * Zeigt den aktuellen Secrets-Manager Status
 */
router.get('/status', async (req, res, next) => {
  try {
    const backend = secretsManager.getBackend()
    res.json({
      backend,
      message: `Verwendet ${backend} Secrets-Backend`,
    })
  } catch (error: any) {
    next(error)
  }
})

/**
 * POST /api/secrets/reload
 * Lädt Secrets neu (nur für lokale Entwicklung)
 */
router.post('/reload', async (req, res, next) => {
  try {
    secretsManager.clearCache()
    await secretsManager.loadSecrets()
    res.json({ message: 'Secrets erfolgreich neu geladen' })
  } catch (error: any) {
    next(error)
  }
})

export default router

