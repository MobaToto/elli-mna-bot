import { secretsManager } from '../services/secretsManager.js'

/**
 * Zentrale Konfiguration für Secrets
 * Lädt Secrets aus dem konfigurierten Secrets-Manager
 */

let secretsCache: Record<string, string | undefined> | null = null

export async function loadConfig() {
  if (!secretsCache) {
    secretsCache = await secretsManager.loadSecrets()
  }
  return secretsCache
}

export async function getConfig(key: string): Promise<string | undefined> {
  if (!secretsCache) {
    await loadConfig()
  }
  return secretsCache?.[key] || await secretsManager.getSecret(key)
}

// Convenience-Funktionen für häufig verwendete Secrets
export async function getOpenAIConfig() {
  // Versuche zuerst direkt aus process.env (für Kompatibilität)
  const apiKey = process.env.OPENAI_API_KEY || await getConfig('OPENAI_API_KEY') || await getConfig('openaiApiKey')
  const model = process.env.OPENAI_MODEL || await getConfig('OPENAI_MODEL') || await getConfig('openaiModel') || 'gpt-4o'
  
  return {
    apiKey,
    model,
  }
}

export async function getDynamicsConfig() {
  return {
    environmentUrl: await getConfig('DYNAMICS_ENVIRONMENT_URL') || await getConfig('dynamicsEnvironmentUrl'),
    clientId: await getConfig('DYNAMICS_CLIENT_ID') || await getConfig('dynamicsClientId'),
    clientSecret: await getConfig('DYNAMICS_CLIENT_SECRET') || await getConfig('dynamicsClientSecret'),
    tenantId: await getConfig('DYNAMICS_TENANT_ID') || await getConfig('dynamicsTenantId'),
  }
}

export async function getGoogleSearchConfig() {
  return {
    apiKey: process.env.GOOGLE_SEARCH_API_KEY || await getConfig('GOOGLE_SEARCH_API_KEY') || await getConfig('googleSearchApiKey'),
    searchEngineId: process.env.GOOGLE_SEARCH_ENGINE_ID || await getConfig('GOOGLE_SEARCH_ENGINE_ID') || await getConfig('googleSearchEngineId'),
  }
}

export async function getOrbisConfig() {
  return {
    apiToken: process.env.ORBIS_API_TOKEN || await getConfig('ORBIS_API_TOKEN') || await getConfig('orbisApiToken'),
    baseUrl: process.env.ORBIS_BASE_URL || await getConfig('ORBIS_BASE_URL') || await getConfig('orbisBaseUrl'),
  }
}

// Initialisiere Config beim Start
loadConfig().catch((error) => {
  console.error('Fehler beim Laden der Konfiguration:', error)
})

