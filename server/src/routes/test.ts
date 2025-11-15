import express from 'express'
import { getOpenAIConfig } from '../config/secrets.js'
import { secretsManager } from '../services/secretsManager.js'

const router = express.Router()

/**
 * GET /api/test/config
 * Testet die Konfiguration
 */
router.get('/config', async (req, res, next) => {
  try {
    const openaiConfig = await getOpenAIConfig()
    const allSecrets = await secretsManager.loadSecrets()
    
    res.json({
      openaiConfig: {
        hasApiKey: !!openaiConfig.apiKey,
        apiKeyLength: openaiConfig.apiKey?.length || 0,
        apiKeyPrefix: openaiConfig.apiKey?.substring(0, 7) || 'none',
        model: openaiConfig.model,
      },
      secretsBackend: secretsManager.getBackend(),
      envOpenAIKey: process.env.OPENAI_API_KEY ? 'present' : 'missing',
    })
  } catch (error: any) {
    next(error)
  }
})

export default router

