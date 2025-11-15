/**
 * Settings Routes
 * 
 * Verwaltet Konfigurationen und externe Anbindungen
 */

import express from 'express'
import { secretsManager } from '../services/secretsManager.js'
import { getDynamicsConfig } from '../config/secrets.js'
import { getOpenAIConfig } from '../config/secrets.js'
import { getGoogleSearchConfig } from '../config/secrets.js'
import { getOrbisConfig } from '../config/secrets.js'
import { dynamics365Service } from '../services/dynamics365Service.js'
import { orbisService } from '../services/orbisService.js'
import { logger } from '../core/logger.js'
import fs from 'fs'
import path from 'path'
import dotenv from 'dotenv'

const router = express.Router()

dotenv.config()

/**
 * GET /api/settings/status
 * Zeigt den Status aller Konfigurationen
 */
router.get('/status', async (req, res, next) => {
  try {
    const [openaiConfig, dynamicsConfig, googleConfig, orbisConfig] = await Promise.all([
      getOpenAIConfig(),
      getDynamicsConfig(),
      getGoogleSearchConfig(),
      getOrbisConfig(),
    ])

    res.json({
      openai: {
        configured: !!openaiConfig.apiKey,
        model: openaiConfig.model || 'gpt-4o',
      },
      dynamics365: {
        configured: !!(dynamicsConfig.environmentUrl && dynamicsConfig.clientId && dynamicsConfig.clientSecret),
        hasEnvironmentUrl: !!dynamicsConfig.environmentUrl,
        hasClientId: !!dynamicsConfig.clientId,
        hasClientSecret: !!dynamicsConfig.clientSecret,
        hasTenantId: !!dynamicsConfig.tenantId,
      },
      googleSearch: {
        configured: !!(googleConfig.apiKey && googleConfig.searchEngineId),
        hasApiKey: !!googleConfig.apiKey,
        hasSearchEngineId: !!googleConfig.searchEngineId,
      },
      orbis: {
        configured: !!orbisConfig.apiToken,
        hasApiToken: !!orbisConfig.apiToken,
        hasBaseUrl: !!orbisConfig.baseUrl,
      },
    })
  } catch (error: any) {
    next(error)
  }
})

/**
 * POST /api/settings/openai
 * Speichert OpenAI Konfiguration
 */
router.post('/openai', async (req, res, next) => {
  try {
    const { apiKey, model } = req.body

    if (!apiKey) {
      return res.status(400).json({ error: 'API-Key ist erforderlich' })
    }

    // Speichere in .env Datei
    await saveToEnvFile({
      OPENAI_API_KEY: apiKey,
      OPENAI_MODEL: model || 'gpt-4o',
    })

    // Lade Secrets neu
    secretsManager.clearCache()
    await secretsManager.loadSecrets()

    logger.info('settings', 'OpenAI Konfiguration gespeichert')

    res.json({ success: true, message: 'OpenAI Konfiguration erfolgreich gespeichert' })
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Speichern der OpenAI Konfiguration', error)
    next(error)
  }
})

/**
 * POST /api/settings/dynamics365
 * Speichert Dynamics 365 Konfiguration
 */
router.post('/dynamics365', async (req, res, next) => {
  try {
    const { environmentUrl, clientId, clientSecret, tenantId } = req.body

    if (!environmentUrl || !clientId || !clientSecret || !tenantId) {
      return res.status(400).json({
        error: 'Alle Felder sind erforderlich: environmentUrl, clientId, clientSecret, tenantId',
      })
    }

    // Validiere URL-Format
    try {
      new URL(environmentUrl)
    } catch {
      return res.status(400).json({ error: 'Ungültige Environment URL' })
    }

    // Speichere in .env Datei
    await saveToEnvFile({
      DYNAMICS_ENVIRONMENT_URL: environmentUrl,
      DYNAMICS_CLIENT_ID: clientId,
      DYNAMICS_CLIENT_SECRET: clientSecret,
      DYNAMICS_TENANT_ID: tenantId,
    })

    // Lade Secrets neu
    secretsManager.clearCache()
    await secretsManager.loadSecrets()

    logger.info('settings', 'Dynamics 365 Konfiguration gespeichert')

    res.json({ success: true, message: 'Dynamics 365 Konfiguration erfolgreich gespeichert' })
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Speichern der Dynamics 365 Konfiguration', error)
    next(error)
  }
})

/**
 * POST /api/settings/google-search
 * Speichert Google Custom Search Konfiguration
 */
router.post('/google-search', async (req, res, next) => {
  try {
    const { apiKey, searchEngineId } = req.body

    if (!apiKey || !searchEngineId) {
      return res.status(400).json({
        error: 'API-Key und Search Engine ID sind erforderlich',
      })
    }

    // Speichere in .env Datei
    await saveToEnvFile({
      GOOGLE_SEARCH_API_KEY: apiKey,
      GOOGLE_SEARCH_ENGINE_ID: searchEngineId,
    })

    // Lade Secrets neu
    secretsManager.clearCache()
    await secretsManager.loadSecrets()

    logger.info('settings', 'Google Search Konfiguration gespeichert')

    res.json({ success: true, message: 'Google Custom Search Konfiguration erfolgreich gespeichert' })
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Speichern der Google Search Konfiguration', error)
    next(error)
  }
})

/**
 * POST /api/settings/test/dynamics365
 * Testet die Dynamics 365 Verbindung
 */
router.post('/test/dynamics365', async (req, res, next) => {
  try {
    const config = await getDynamicsConfig()

    if (!config.environmentUrl || !config.clientId || !config.clientSecret || !config.tenantId) {
      return res.status(400).json({
        error: 'Dynamics 365 ist nicht vollständig konfiguriert',
      })
    }

    // Teste Verbindung
    const success = await dynamics365Service.initialize({
      environmentUrl: config.environmentUrl!,
      clientId: config.clientId!,
      clientSecret: config.clientSecret!,
      tenantId: config.tenantId!,
    })

    if (success) {
      const connectionTest = await dynamics365Service.testConnection()
      res.json({
        success: connectionTest,
        message: connectionTest
          ? 'Verbindung erfolgreich getestet'
          : 'Verbindung fehlgeschlagen',
      })
    } else {
      res.status(500).json({
        success: false,
        message: 'Initialisierung fehlgeschlagen',
      })
    }
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Testen der Dynamics 365 Verbindung', error)
    res.status(500).json({
      success: false,
      message: error.message || 'Fehler beim Testen der Verbindung',
    })
  }
})

/**
 * POST /api/settings/test/openai
 * Testet die OpenAI Verbindung
 */
router.post('/test/openai', async (req, res, next) => {
  try {
    const config = await getOpenAIConfig()

    if (!config.apiKey) {
      return res.status(400).json({
        error: 'OpenAI API-Key ist nicht konfiguriert',
      })
    }

    // Teste mit einfacher Anfrage
    const OpenAI = (await import('openai')).default
    const openai = new OpenAI({ apiKey: config.apiKey })

    const completion = await openai.chat.completions.create({
        model: config.model || 'gpt-4o',
      messages: [{ role: 'user', content: 'Test' }],
      max_tokens: 5,
    })

    res.json({
      success: true,
      message: 'OpenAI Verbindung erfolgreich getestet',
      model: config.model,
    })
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Testen der OpenAI Verbindung', error)
    res.status(500).json({
      success: false,
      message: error.message || 'Fehler beim Testen der Verbindung',
    })
  }
})

/**
 * POST /api/settings/test/google-search
 * Testet die Google Custom Search Verbindung
 */
router.post('/test/google-search', async (req, res, next) => {
  try {
    const config = await getGoogleSearchConfig()

    if (!config.apiKey || !config.searchEngineId) {
      return res.status(400).json({
        success: false,
        error: 'Google Custom Search ist nicht vollständig konfiguriert',
        message: 'Bitte geben Sie sowohl API-Key als auch Search Engine ID ein.',
      })
    }

    // Teste mit einfacher Suche
    const axios = (await import('axios')).default
    
    try {
      const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
        params: {
          key: config.apiKey,
          cx: config.searchEngineId,
          q: 'test',
          num: 1,
        },
      })

      res.json({
        success: true,
        message: 'Google Custom Search Verbindung erfolgreich getestet',
      })
    } catch (apiError: any) {
      // Detaillierte Fehleranalyse
      const statusCode = apiError.response?.status
      const errorData = apiError.response?.data

      let errorMessage = 'Fehler beim Testen der Verbindung'
      let errorDetails: string[] = []

      if (statusCode === 403) {
        errorMessage = 'Zugriff verweigert (403 Forbidden)'
        errorDetails.push('Mögliche Ursachen:')
        errorDetails.push('1. API-Key ist ungültig oder abgelaufen')
        errorDetails.push('2. Custom Search API ist nicht aktiviert')
        errorDetails.push('3. API-Key hat keine Berechtigung für Custom Search API')
        errorDetails.push('4. Search Engine ID ist falsch oder gehört zu einem anderen Projekt')
        errorDetails.push('5. Tägliches Quota wurde überschritten')
        
        if (errorData?.error?.message) {
          errorDetails.push(`\nAPI-Fehlermeldung: ${errorData.error.message}`)
        }
      } else if (statusCode === 400) {
        errorMessage = 'Ungültige Anfrage (400 Bad Request)'
        errorDetails.push('Mögliche Ursachen:')
        errorDetails.push('1. Search Engine ID (CX) ist ungültig')
        errorDetails.push('2. API-Key Format ist falsch')
        
        if (errorData?.error?.message) {
          errorDetails.push(`\nAPI-Fehlermeldung: ${errorData.error.message}`)
        }
      } else if (statusCode === 401) {
        errorMessage = 'Nicht autorisiert (401 Unauthorized)'
        errorDetails.push('Mögliche Ursachen:')
        errorDetails.push('1. API-Key ist ungültig')
        errorDetails.push('2. API-Key wurde gelöscht oder deaktiviert')
      }

      logger.error('settings', 'Google Search API Fehler', new Error(`Status: ${statusCode}, API Error: ${errorData?.error?.message || apiError.message}`), {
        statusCode,
        errorData,
        apiKey: config.apiKey ? `${config.apiKey.substring(0, 10)}...` : 'nicht gesetzt',
        searchEngineId: config.searchEngineId ? `${config.searchEngineId.substring(0, 10)}...` : 'nicht gesetzt',
      })

      const responseStatus = statusCode && statusCode >= 400 && statusCode < 600 ? statusCode : 500
      
      res.status(responseStatus).json({
        success: false,
        message: errorMessage,
        details: errorDetails,
        statusCode: statusCode || 500,
        apiError: errorData?.error?.message || apiError.message,
      })
    }
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Testen der Google Search Verbindung', error)
    res.status(500).json({
      success: false,
      message: error.message || 'Fehler beim Testen der Verbindung',
    })
  }
})

/**
 * POST /api/settings/orbis
 * Speichert Orbis Konfiguration
 */
router.post('/orbis', async (req, res, next) => {
  try {
    const { apiToken, baseUrl } = req.body

    if (!apiToken) {
      return res.status(400).json({ error: 'API-Token ist erforderlich' })
    }

    // Speichere in .env Datei
    const envVars: Record<string, string> = {
      ORBIS_API_TOKEN: apiToken,
    }
    if (baseUrl) {
      envVars.ORBIS_BASE_URL = baseUrl
    }

    await saveToEnvFile(envVars)

    // Lade Secrets neu
    secretsManager.clearCache()
    await secretsManager.loadSecrets()

    // Initialisiere Orbis Service
    const config = await getOrbisConfig()
    await orbisService.initialize({
      apiToken: config.apiToken!,
      baseUrl: config.baseUrl,
    })

    logger.info('settings', 'Orbis Konfiguration gespeichert')

    res.json({ success: true, message: 'Orbis Konfiguration erfolgreich gespeichert' })
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Speichern der Orbis Konfiguration', error)
    res.status(500).json({ success: false, error: error.message })
  }
})

/**
 * POST /api/settings/test/orbis
 * Testet die Orbis Verbindung
 */
router.post('/test/orbis', async (req, res, next) => {
  try {
    const config = await getOrbisConfig()

    if (!config.apiToken) {
      return res.status(400).json({
        success: false,
        error: 'Orbis API-Token ist nicht konfiguriert',
        message: 'Bitte geben Sie den Orbis API-Token ein.',
      })
    }

    // Initialisiere Service falls noch nicht geschehen
    await orbisService.initialize({
      apiToken: config.apiToken,
      baseUrl: config.baseUrl,
    })

    // Teste Verbindung
    const isConnected = await orbisService.testConnection()

    if (isConnected) {
      res.json({
        success: true,
        message: 'Orbis Verbindung erfolgreich getestet',
      })
    } else {
      res.status(500).json({
        success: false,
        message: 'Verbindungstest fehlgeschlagen. Bitte prüfen Sie den API-Token.',
        details: [
          'Mögliche Ursachen:',
          '1. API-Token ist ungültig oder abgelaufen',
          '2. API-Token hat keine Berechtigung',
          '3. Rate Limit wurde überschritten',
          '4. API-Base-URL ist falsch konfiguriert',
        ],
      })
    }
  } catch (error: any) {
    logger.error('settings', 'Fehler beim Testen der Orbis Verbindung', error)
    res.status(500).json({
      success: false,
      message: error.message || 'Fehler beim Testen der Verbindung',
    })
  }
})

// ============================================================================
// Helper Functions
// ============================================================================

async function saveToEnvFile(envVars: Record<string, string>): Promise<void> {
  // Prüfe ob wir im server-Verzeichnis sind
  const isInServerDir = process.cwd().endsWith('server')
  const envPath = isInServerDir
    ? path.join(process.cwd(), '.env')
    : path.join(process.cwd(), 'server', '.env')

  // Erstelle .env Datei falls sie nicht existiert
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, '', 'utf-8')
  }

  // Lade bestehende .env Datei
  let envContent = fs.readFileSync(envPath, 'utf-8')

  // Aktualisiere oder füge Variablen hinzu
  const lines = envContent.split('\n')
  const updatedLines: string[] = []
  const keysToAdd = new Set(Object.keys(envVars))

  for (const line of lines) {
    let updated = false
    for (const [key, value] of Object.entries(envVars)) {
      if (line.trim().startsWith(`${key}=`)) {
        updatedLines.push(`${key}=${value}`)
        keysToAdd.delete(key)
        updated = true
        break
      }
    }
    if (!updated) {
      updatedLines.push(line)
    }
  }

  // Füge neue Variablen hinzu
  for (const key of keysToAdd) {
    updatedLines.push(`${key}=${envVars[key]}`)
  }

  // Speichere .env Datei
  fs.writeFileSync(envPath, updatedLines.join('\n'), 'utf-8')
}

export default router

