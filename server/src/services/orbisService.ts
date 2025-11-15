/**
 * Orbis Service
 * 
 * Integration mit Bureau van Dijk Orbis REST API
 * Dokumentation: https://www.postman.com/orbisrest/orbis-rest-documentation-s-public-workspace
 */

import axios, { AxiosInstance } from 'axios'
import { logger } from '../core/logger.js'
import { OrbisError } from '../core/errors.js'

export interface OrbisConfig {
  apiToken: string
  baseUrl?: string // Optional: Custom API base URL
}

export interface OrbisCompanySearchCriteria {
  companyName?: string
  country?: string
  industry?: string
  revenueMin?: number
  revenueMax?: number
  employeesMin?: number
  employeesMax?: number
  limit?: number
  offset?: number
}

export interface OrbisCompany {
  id: string
  name: string
  country: string
  industry?: string
  revenue?: number
  employees?: number
  website?: string
  address?: string
  phone?: string
  email?: string
  description?: string
  financialData?: {
    revenue?: number
    profit?: number
    assets?: number
    equity?: number
    year?: number
  }
  ownership?: {
    ultimateOwner?: string
    ownershipPercentage?: number
  }
  subsidiaries?: Array<{
    name: string
    country: string
    ownershipPercentage?: number
  }>
}

export class OrbisService {
  private apiClient: AxiosInstance | null = null
  private config: OrbisConfig | null = null
  private readonly defaultBaseUrl = 'https://api.bvdinfo.com/v1' // Beispiel-URL, bitte prüfen

  /**
   * Initialisiert den Orbis Service
   */
  async initialize(config: OrbisConfig): Promise<boolean> {
    try {
      this.config = config
      const baseURL = config.baseUrl || this.defaultBaseUrl

      this.apiClient = axios.create({
        baseURL,
        headers: {
          'ApiToken': config.apiToken,
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        timeout: 30000, // 30 Sekunden Timeout
      })

      // Teste Verbindung
      const isConnected = await this.testConnection()
      if (isConnected) {
        logger.info('orbis', 'Orbis Service erfolgreich initialisiert')
      } else {
        logger.warn('orbis', 'Orbis Service initialisiert, aber Verbindungstest fehlgeschlagen')
      }

      return isConnected
    } catch (error: any) {
      logger.error('orbis', 'Fehler bei Orbis Initialisierung', error)
      throw new OrbisError('Fehler bei der Initialisierung des Orbis Services', {
        originalError: error.message,
      })
    }
  }

  /**
   * Testet die Verbindung zur Orbis API
   */
  async testConnection(): Promise<boolean> {
    if (!this.apiClient || !this.config) {
      return false
    }

    try {
      // Einfache Testabfrage (beispielhaft - bitte an echte API anpassen)
      // Die tatsächliche API-Struktur muss aus der Orbis-Dokumentation entnommen werden
      const response = await this.apiClient.get('/companies', {
        params: {
          limit: 1,
        },
      })

      return response.status === 200
    } catch (error: any) {
      if (error.response?.status === 401) {
        logger.error('orbis', 'Orbis API: Ungültiger API-Token')
        return false
      }
      logger.warn('orbis', 'Orbis Verbindungstest fehlgeschlagen', error)
      return false
    }
  }

  /**
   * Sucht Unternehmen in Orbis
   */
  async searchCompanies(criteria: OrbisCompanySearchCriteria): Promise<OrbisCompany[]> {
    if (!this.apiClient) {
      throw new OrbisError('Orbis Service nicht initialisiert')
    }

    try {
      logger.info('orbis', 'Suche Unternehmen in Orbis', criteria)

      // Beispiel-API-Aufruf (bitte an echte Orbis API-Struktur anpassen)
      const params: any = {
        limit: criteria.limit || 50,
        offset: criteria.offset || 0,
      }

      if (criteria.companyName) {
        params.name = criteria.companyName
      }
      if (criteria.country) {
        params.country = criteria.country
      }
      if (criteria.industry) {
        params.industry = criteria.industry
      }
      if (criteria.revenueMin || criteria.revenueMax) {
        params.revenue = {
          min: criteria.revenueMin,
          max: criteria.revenueMax,
        }
      }
      if (criteria.employeesMin || criteria.employeesMax) {
        params.employees = {
          min: criteria.employeesMin,
          max: criteria.employeesMax,
        }
      }

      const response = await this.apiClient.get('/companies', { params })

      // Transformiere API-Response zu OrbisCompany-Format
      const companies = this.transformCompanies(response.data)

      logger.info('orbis', 'Unternehmen gefunden', { count: companies.length })
      return companies
    } catch (error: any) {
      logger.error('orbis', 'Fehler bei Unternehmenssuche', error)
      
      if (error.response?.status === 401) {
        throw new OrbisError('Ungültiger Orbis API-Token', {
          originalError: 'Unauthorized',
        })
      }
      if (error.response?.status === 400) {
        throw new OrbisError('Ungültige Suchkriterien', {
          originalError: error.response.data?.message || 'Bad Request',
        })
      }

      throw new OrbisError('Fehler bei der Unternehmenssuche in Orbis', {
        originalError: error.message,
      })
    }
  }

  /**
   * Ruft detaillierte Firmendaten ab
   */
  async getCompanyDetails(companyId: string): Promise<OrbisCompany | null> {
    if (!this.apiClient) {
      throw new OrbisError('Orbis Service nicht initialisiert')
    }

    try {
      logger.info('orbis', 'Rufe Firmendetails ab', { companyId })

      const response = await this.apiClient.get(`/companies/${companyId}`)
      const company = this.transformCompany(response.data)

      logger.info('orbis', 'Firmendetails abgerufen', { companyId, name: company.name })
      return company
    } catch (error: any) {
      logger.error('orbis', 'Fehler beim Abrufen der Firmendetails', error)
      
      if (error.response?.status === 404) {
        return null
      }

      throw new OrbisError('Fehler beim Abrufen der Firmendetails', {
        originalError: error.message,
      })
    }
  }

  /**
   * Ruft Finanzdaten für ein Unternehmen ab
   */
  async getCompanyFinancials(companyId: string, year?: number): Promise<any> {
    if (!this.apiClient) {
      throw new OrbisError('Orbis Service nicht initialisiert')
    }

    try {
      logger.info('orbis', 'Rufe Finanzdaten ab', { companyId, year })

      const params = year ? { year } : {}
      const response = await this.apiClient.get(`/companies/${companyId}/financials`, { params })

      return response.data
    } catch (error: any) {
      logger.error('orbis', 'Fehler beim Abrufen der Finanzdaten', error)
      throw new OrbisError('Fehler beim Abrufen der Finanzdaten', {
        originalError: error.message,
      })
    }
  }

  /**
   * Ruft Eigentümerstruktur ab
   */
  async getOwnershipStructure(companyId: string): Promise<any> {
    if (!this.apiClient) {
      throw new OrbisError('Orbis Service nicht initialisiert')
    }

    try {
      logger.info('orbis', 'Rufe Eigentümerstruktur ab', { companyId })

      const response = await this.apiClient.get(`/companies/${companyId}/ownership`)
      return response.data
    } catch (error: any) {
      logger.error('orbis', 'Fehler beim Abrufen der Eigentümerstruktur', error)
      throw new OrbisError('Fehler beim Abrufen der Eigentümerstruktur', {
        originalError: error.message,
      })
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  /**
   * Transformiert API-Response zu OrbisCompany-Format
   */
  private transformCompanies(data: any): OrbisCompany[] {
    // Die tatsächliche Transformation hängt von der Orbis API-Response-Struktur ab
    // Dies ist ein Beispiel - bitte an echte API-Struktur anpassen
    
    if (Array.isArray(data)) {
      return data.map((item) => this.transformCompany(item))
    }
    
    if (data.companies && Array.isArray(data.companies)) {
      return data.companies.map((item: any) => this.transformCompany(item))
    }

    if (data.data && Array.isArray(data.data)) {
      return data.data.map((item: any) => this.transformCompany(item))
    }

    return []
  }

  /**
   * Transformiert einzelnes Unternehmen
   */
  private transformCompany(item: any): OrbisCompany {
    return {
      id: item.id || item.bvdId || item.companyId || '',
      name: item.name || item.companyName || '',
      country: item.country || item.countryCode || '',
      industry: item.industry || item.sector || item.naceCode || undefined,
      revenue: item.revenue || item.turnover || item.sales || undefined,
      employees: item.employees || item.numberOfEmployees || undefined,
      website: item.website || item.url || undefined,
      address: item.address || item.registeredAddress || undefined,
      phone: item.phone || item.telephone || undefined,
      email: item.email || undefined,
      description: item.description || item.businessDescription || undefined,
      financialData: item.financialData || item.financials ? {
        revenue: item.financialData?.revenue || item.financials?.revenue,
        profit: item.financialData?.profit || item.financials?.profit,
        assets: item.financialData?.assets || item.financials?.assets,
        equity: item.financialData?.equity || item.financials?.equity,
        year: item.financialData?.year || item.financials?.year,
      } : undefined,
      ownership: item.ownership ? {
        ultimateOwner: item.ownership.ultimateOwner || item.ownership.parentCompany,
        ownershipPercentage: item.ownership.percentage,
      } : undefined,
      subsidiaries: item.subsidiaries || item.daughters ? (item.subsidiaries || item.daughters).map((sub: any) => ({
        name: sub.name || sub.companyName,
        country: sub.country || sub.countryCode,
        ownershipPercentage: sub.ownershipPercentage || sub.percentage,
      })) : undefined,
    }
  }
}

// Singleton Instance
export const orbisService = new OrbisService()

