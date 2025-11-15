import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'

dotenv.config()

export interface Secrets {
  openaiApiKey?: string
  openaiModel?: string
  dynamicsEnvironmentUrl?: string
  dynamicsClientId?: string
  dynamicsClientSecret?: string
  dynamicsTenantId?: string
  googleSearchApiKey?: string
  googleSearchEngineId?: string
  [key: string]: string | undefined
}

export type SecretsBackend = 'local' | 'azure' | 'aws' | 'env'

class SecretsManager {
  private backend: SecretsBackend
  private cache: Map<string, string> = new Map()
  private cacheExpiry: Map<string, number> = new Map()
  private readonly CACHE_TTL = 5 * 60 * 1000 // 5 Minuten

  constructor(backend: SecretsBackend = 'local') {
    this.backend = backend || this.detectBackend()
  }

  /**
   * Erkennt automatisch den besten Secrets-Backend
   */
  private detectBackend(): SecretsBackend {
    // Prüfe auf Cloud-Umgebungen
    if (process.env.AZURE_KEY_VAULT_NAME) {
      return 'azure'
    }
    if (process.env.AWS_SECRETS_MANAGER_SECRET_NAME) {
      return 'aws'
    }
    // Fallback auf lokale .env Datei
    return 'local'
  }

  /**
   * Lädt alle Secrets
   */
  async loadSecrets(): Promise<Secrets> {
    switch (this.backend) {
      case 'azure':
        return await this.loadFromAzureKeyVault()
      case 'aws':
        return await this.loadFromAWSSecretsManager()
      case 'env':
        return this.loadFromEnv()
      case 'local':
      default:
        return await this.loadFromLocal()
    }
  }

  /**
   * Lädt ein einzelnes Secret
   */
  async getSecret(key: string): Promise<string | undefined> {
    // Prüfe Cache
    const cached = this.getCachedSecret(key)
    if (cached) return cached

    // Lade Secret
    let value: string | undefined

    switch (this.backend) {
      case 'azure':
        value = await this.getSecretFromAzure(key)
        break
      case 'aws':
        value = await this.getSecretFromAWS(key)
        break
      case 'env':
        value = process.env[key]
        break
      case 'local':
      default:
        value = await this.getSecretFromLocal(key)
    }

    // Cache Secret
    if (value) {
      this.cacheSecret(key, value)
    }

    return value
  }

  /**
   * Setzt ein Secret (nur für lokale Entwicklung)
   */
  async setSecret(key: string, value: string): Promise<void> {
    if (this.backend !== 'local') {
      throw new Error('setSecret ist nur für lokale Entwicklung verfügbar')
    }

    await this.setSecretInLocal(key, value)
    this.cacheSecret(key, value)
  }

  /**
   * Lädt Secrets aus lokaler .env Datei
   */
  private async loadFromLocal(): Promise<Secrets> {
    const envPath = path.join(process.cwd(), '.env')
    
    if (!fs.existsSync(envPath)) {
      console.warn('⚠️  .env Datei nicht gefunden. Verwende Umgebungsvariablen.')
      return this.loadFromEnv()
    }

    // Lade .env Datei
    const envContent = fs.readFileSync(envPath, 'utf-8')
    const secrets: Secrets = {}

    // Parse .env Datei
    envContent.split('\n').forEach((line) => {
      const trimmed = line.trim()
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=')
        if (key && valueParts.length > 0) {
          const value = valueParts.join('=').replace(/^["']|["']$/g, '')
          secrets[key.trim()] = value.trim()
        }
      }
    })

    return secrets
  }

  /**
   * Lädt Secrets aus Umgebungsvariablen
   */
  private loadFromEnv(): Secrets {
    return {
      openaiApiKey: process.env.OPENAI_API_KEY,
      openaiModel: process.env.OPENAI_MODEL,
      dynamicsEnvironmentUrl: process.env.DYNAMICS_ENVIRONMENT_URL,
      dynamicsClientId: process.env.DYNAMICS_CLIENT_ID,
      dynamicsClientSecret: process.env.DYNAMICS_CLIENT_SECRET,
      dynamicsTenantId: process.env.DYNAMICS_TENANT_ID,
      googleSearchApiKey: process.env.GOOGLE_SEARCH_API_KEY,
      googleSearchEngineId: process.env.GOOGLE_SEARCH_ENGINE_ID,
    }
  }

  /**
   * Lädt Secret aus lokaler .env Datei
   */
  private async getSecretFromLocal(key: string): Promise<string | undefined> {
    const secrets = await this.loadFromLocal()
    return secrets[key]
  }

  /**
   * Setzt Secret in lokaler .env Datei
   */
  private async setSecretInLocal(key: string, value: string): Promise<void> {
    const envPath = path.join(process.cwd(), '.env')
    let envContent = ''

    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf-8')
    }

    // Ersetze oder füge Secret hinzu
    const lines = envContent.split('\n')
    let found = false

    const updatedLines = lines.map((line) => {
      if (line.trim().startsWith(`${key}=`)) {
        found = true
        return `${key}=${value}`
      }
      return line
    })

    if (!found) {
      updatedLines.push(`${key}=${value}`)
    }

    fs.writeFileSync(envPath, updatedLines.join('\n'), 'utf-8')
  }

  /**
   * Lädt Secrets aus Azure Key Vault
   */
  private async loadFromAzureKeyVault(): Promise<Secrets> {
    // TODO: Implementiere Azure Key Vault Integration
    // Benötigt: @azure/keyvault-secrets
    const vaultName = process.env.AZURE_KEY_VAULT_NAME
    if (!vaultName) {
      throw new Error('AZURE_KEY_VAULT_NAME Umgebungsvariable nicht gesetzt')
    }

    console.log('🔐 Lade Secrets aus Azure Key Vault:', vaultName)
    
    // Placeholder - für echte Implementierung:
    // const { SecretClient } = require('@azure/keyvault-secrets')
    // const { DefaultAzureCredential } = require('@azure/identity')
    // const credential = new DefaultAzureCredential()
    // const client = new SecretClient(`https://${vaultName}.vault.azure.net`, credential)
    
    // Fallback auf Umgebungsvariablen
    return this.loadFromEnv()
  }

  /**
   * Lädt einzelnes Secret aus Azure Key Vault
   */
  private async getSecretFromAzure(key: string): Promise<string | undefined> {
    const secrets = await this.loadFromAzureKeyVault()
    return secrets[key]
  }

  /**
   * Lädt Secrets aus AWS Secrets Manager
   */
  private async loadFromAWSSecretsManager(): Promise<Secrets> {
    // TODO: Implementiere AWS Secrets Manager Integration
    // Benötigt: aws-sdk
    const secretName = process.env.AWS_SECRETS_MANAGER_SECRET_NAME
    if (!secretName) {
      throw new Error('AWS_SECRETS_MANAGER_SECRET_NAME Umgebungsvariable nicht gesetzt')
    }

    console.log('🔐 Lade Secrets aus AWS Secrets Manager:', secretName)
    
    // Placeholder - für echte Implementierung:
    // const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager')
    // const client = new SecretsManagerClient({ region: process.env.AWS_REGION })
    // const command = new GetSecretValueCommand({ SecretId: secretName })
    // const response = await client.send(command)
    // return JSON.parse(response.SecretString)
    
    // Fallback auf Umgebungsvariablen
    return this.loadFromEnv()
  }

  /**
   * Lädt einzelnes Secret aus AWS Secrets Manager
   */
  private async getSecretFromAWS(key: string): Promise<string | undefined> {
    const secrets = await this.loadFromAWSSecretsManager()
    return secrets[key]
  }

  /**
   * Cached ein Secret
   */
  private cacheSecret(key: string, value: string): void {
    this.cache.set(key, value)
    this.cacheExpiry.set(key, Date.now() + this.CACHE_TTL)
  }

  /**
   * Ruft ein gecachtes Secret ab
   */
  private getCachedSecret(key: string): string | undefined {
    const expiry = this.cacheExpiry.get(key)
    if (expiry && expiry > Date.now()) {
      return this.cache.get(key)
    }
    // Cache abgelaufen
    this.cache.delete(key)
    this.cacheExpiry.delete(key)
    return undefined
  }

  /**
   * Leert den Cache
   */
  clearCache(): void {
    this.cache.clear()
    this.cacheExpiry.clear()
  }

  /**
   * Gibt den aktuellen Backend zurück
   */
  getBackend(): SecretsBackend {
    return this.backend
  }
}

// Singleton Instance
let secretsManagerInstance: SecretsManager | null = null

export function getSecretsManager(backend?: SecretsBackend): SecretsManager {
  if (!secretsManagerInstance) {
    secretsManagerInstance = new SecretsManager(backend)
  }
  return secretsManagerInstance
}

export const secretsManager = getSecretsManager()

