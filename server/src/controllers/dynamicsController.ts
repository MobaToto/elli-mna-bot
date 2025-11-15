import { dynamics365Service, DynamicsConfig } from '../services/dynamics365Service.js'
import { getDynamicsConfig } from '../config/secrets.js'

export const dynamicsController = {
  /**
   * Initialisiert die Dynamics 365 Verbindung
   */
  async initialize(req: any, res: any, next: any) {
    try {
      const secrets = await getDynamicsConfig()
      const config: DynamicsConfig = {
        environmentUrl: secrets.environmentUrl || '',
        clientId: secrets.clientId || '',
        clientSecret: secrets.clientSecret || '',
        tenantId: secrets.tenantId || '',
      }

      if (!config.environmentUrl || !config.clientId || !config.clientSecret || !config.tenantId) {
        return res.status(400).json({
          error: 'Dynamics 365 Konfiguration unvollständig. Bitte prüfen Sie die Umgebungsvariablen.',
        })
      }

      const success = await dynamics365Service.initialize(config)
      
      if (success) {
        res.json({ message: 'Dynamics 365 Verbindung erfolgreich initialisiert' })
      } else {
        res.status(500).json({ error: 'Fehler bei der Initialisierung' })
      }
    } catch (error: any) {
      next(error)
    }
  },

  /**
   * Testet die Verbindung zu Dynamics 365
   */
  async testConnection(req: any, res: any, next: any) {
    try {
      const isConnected = await dynamics365Service.testConnection()
      res.json({ connected: isConnected })
    } catch (error: any) {
      next(error)
    }
  },
}

