import axios, { AxiosInstance } from 'axios'

export interface DynamicsConfig {
  environmentUrl: string
  clientId: string
  clientSecret: string
  tenantId: string
  apiVersion?: string
}

export interface Contact {
  contactid: string
  fullname: string
  emailaddress1?: string
  telephone1?: string
  jobtitle?: string
  companyname?: string
  parentcustomerid?: string
}

export interface Account {
  accountid: string
  name: string
  industrycode?: number
  address1_city?: string
  address1_country?: string
  websiteurl?: string
  revenue?: number
  description?: string
}

export interface InvestorProfile {
  accountid: string
  name: string
  investmentFocus?: string[]
  portfolioCompanies?: string[]
  investmentSize?: { min: number; max: number }
  industries?: string[]
  regions?: string[]
}

class Dynamics365Service {
  private config: DynamicsConfig | null = null
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null
  private apiClient: AxiosInstance | null = null
  private apiVersion: string = 'v9.2'

  /**
   * Initialisiert die Verbindung zu Dynamics 365
   */
  async initialize(config: DynamicsConfig): Promise<boolean> {
    try {
      this.config = config
      this.apiVersion = config.apiVersion || 'v9.2'
      
      // Erstelle API Client
      this.apiClient = axios.create({
        baseURL: `${config.environmentUrl}/api/data/${this.apiVersion}`,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
      })

      // Authentifiziere
      await this.authenticate()
      return true
    } catch (error) {
      console.error('Fehler bei Dynamics 365 Initialisierung:', error)
      return false
    }
  }

  /**
   * Authentifiziert sich bei Dynamics 365 über OAuth 2.0 Client Credentials Flow
   */
  private async authenticate(): Promise<void> {
    if (!this.config) {
      throw new Error('Konfiguration nicht gesetzt')
    }

    try {
      const tokenUrl = `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/token`
      
      const params = new URLSearchParams()
      params.append('client_id', this.config.clientId)
      params.append('client_secret', this.config.clientSecret)
      params.append('scope', `${this.config.environmentUrl}/.default`)
      params.append('grant_type', 'client_credentials')

      const response = await axios.post(tokenUrl, params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      })

      this.accessToken = response.data.access_token
      const expiresIn = response.data.expires_in || 3600
      this.tokenExpiry = new Date(Date.now() + expiresIn * 1000)

      // Setze Authorization Header für API Client
      if (this.apiClient) {
        this.apiClient.defaults.headers.common['Authorization'] = `Bearer ${this.accessToken}`
      }

      console.log('✅ Erfolgreich bei Dynamics 365 authentifiziert')
    } catch (error: any) {
      console.error('Authentifizierungsfehler:', error.response?.data || error.message)
      throw new Error('Fehler bei der Authentifizierung mit Dynamics 365')
    }
  }

  /**
   * Stellt sicher, dass ein gültiger Token vorhanden ist
   */
  private async ensureAuthenticated(): Promise<void> {
    if (!this.accessToken || !this.tokenExpiry || this.tokenExpiry <= new Date()) {
      await this.authenticate()
    }
  }

  /**
   * Sucht strategische Investoren für ein Zielunternehmen
   */
  async findStrategicInvestors(
    targetCompany: string,
    criteria?: {
      industries?: string[]
      investmentSize?: { min: number; max: number }
      regions?: string[]
    }
  ): Promise<InvestorProfile[]> {
    await this.ensureAuthenticated()
    if (!this.apiClient) throw new Error('API Client nicht initialisiert')

    try {
      // Baue Filter-Query für OData
      let filter = `statecode eq 0` // Nur aktive Accounts
      
      // Erweitere Filter basierend auf Kriterien
      if (criteria?.industries && criteria.industries.length > 0) {
        const industryFilters = criteria.industries.map(
          (ind) => `industrycode eq ${ind}`
        ).join(' or ')
        filter += ` and (${industryFilters})`
      }

      // TODO: Erweitere Filter für Investment-Größe, Regionen, etc.
      // Dies erfordert Custom Fields im Dynamics Schema

      const response = await this.apiClient.get('/accounts', {
        params: {
          $filter: filter,
          $select: 'accountid,name,industrycode,address1_city,address1_country,revenue,description',
          $top: 50,
        },
      })

      // Transformiere zu InvestorProfile
      return response.data.value.map((account: any) => ({
        accountid: account.accountid,
        name: account.name,
        industries: account.industrycode ? [this.getIndustryName(account.industrycode)] : [],
        regions: account.address1_country ? [account.address1_country] : [],
      }))
    } catch (error: any) {
      console.error('Fehler bei Investorensuche:', error.response?.data || error.message)
      throw new Error('Fehler bei der Suche nach Investoren')
    }
  }

  /**
   * Ruft Kontakte für ein Account ab
   */
  async getContactsForAccount(accountId: string): Promise<Contact[]> {
    await this.ensureAuthenticated()
    if (!this.apiClient) throw new Error('API Client nicht initialisiert')

    try {
      const response = await this.apiClient.get('/contacts', {
        params: {
          $filter: `_parentcustomerid_value eq ${accountId} and statecode eq 0`,
          $select: 'contactid,fullname,emailaddress1,telephone1,jobtitle,companyname',
        },
      })

      return response.data.value
    } catch (error: any) {
      console.error('Fehler beim Abrufen von Kontakten:', error.response?.data || error.message)
      throw new Error('Fehler beim Abrufen von Kontakten')
    }
  }

  /**
   * Erstellt oder aktualisiert einen Account im CRM
   */
  async upsertAccount(account: Partial<Account>): Promise<Account> {
    await this.ensureAuthenticated()
    if (!this.apiClient) throw new Error('API Client nicht initialisiert')

    try {
      // Prüfe ob Account bereits existiert (z.B. über Name)
      if (account.name) {
        const existing = await this.apiClient.get('/accounts', {
          params: {
            $filter: `name eq '${account.name.replace(/'/g, "''")}'`,
            $select: 'accountid',
            $top: 1,
          },
        })

        if (existing.data.value.length > 0) {
          // Update existing
          const accountId = existing.data.value[0].accountid
          await this.apiClient.patch(`/accounts(${accountId})`, account)
          return { ...account, accountid: accountId } as Account
        }
      }

      // Create new
      const response = await this.apiClient.post('/accounts', account)
      return response.data
    } catch (error: any) {
      console.error('Fehler beim Erstellen/Aktualisieren von Account:', error.response?.data || error.message)
      throw new Error('Fehler beim Erstellen/Aktualisieren von Account')
    }
  }

  /**
   * Erstellt oder aktualisiert einen Kontakt im CRM
   */
  async upsertContact(contact: Partial<Contact>, accountId?: string): Promise<Contact> {
    await this.ensureAuthenticated()
    if (!this.apiClient) throw new Error('API Client nicht initialisiert')

    try {
      // Prüfe ob Kontakt bereits existiert (z.B. über Email)
      if (contact.emailaddress1) {
        const existing = await this.apiClient.get('/contacts', {
          params: {
            $filter: `emailaddress1 eq '${contact.emailaddress1.replace(/'/g, "''")}'`,
            $select: 'contactid',
            $top: 1,
          },
        })

        if (existing.data.value.length > 0) {
          // Update existing
          const contactId = existing.data.value[0].contactid
          const updateData: any = { ...contact }
          if (accountId) {
            updateData['parentcustomerid_account@odata.bind'] = `/accounts(${accountId})`
          }
          await this.apiClient.patch(`/contacts(${contactId})`, updateData)
          return { ...contact, contactid: contactId } as Contact
        }
      }

      // Create new
      const createData: any = { ...contact }
      if (accountId) {
        createData['parentcustomerid_account@odata.bind'] = `/accounts(${accountId})`
      }
      const response = await this.apiClient.post('/contacts', createData)
      return response.data
    } catch (error: any) {
      console.error('Fehler beim Erstellen/Aktualisieren von Kontakt:', error.response?.data || error.message)
      throw new Error('Fehler beim Erstellen/Aktualisieren von Kontakt')
    }
  }

  /**
   * Prüft die Verbindung zum Dataverse
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.ensureAuthenticated()
      if (!this.apiClient) return false

      // Führe eine einfache Abfrage durch
      await this.apiClient.get('/accounts', {
        params: {
          $top: 1,
          $select: 'accountid',
        },
      })

      return true
    } catch (error) {
      console.error('Verbindungstest fehlgeschlagen:', error)
      return false
    }
  }

  /**
   * Konvertiert Industry Code zu Name (vereinfacht)
   */
  private getIndustryName(code: number): string {
    // TODO: Implementiere vollständige Industry Code Mapping
    // Dies sollte aus Dynamics Metadata abgerufen werden
    const industries: Record<number, string> = {
      1: 'Banking',
      2: 'Consulting',
      3: 'Technology',
      // ... weitere Codes
    }
    return industries[code] || `Industry ${code}`
  }

  /**
   * Batch-Import von Accounts
   */
  async batchImportAccounts(accounts: Partial<Account>[]): Promise<{ imported: number; errors: number }> {
    let imported = 0
    let errors = 0

    for (const account of accounts) {
      try {
        await this.upsertAccount(account)
        imported++
      } catch (error) {
        console.error(`Fehler beim Import von Account ${account.name}:`, error)
        errors++
      }
    }

    return { imported, errors }
  }

  /**
   * Batch-Import von Kontakten
   */
  async batchImportContacts(
    contacts: Partial<Contact>[],
    accountMapping?: Map<string, string>
  ): Promise<{ imported: number; errors: number }> {
    let imported = 0
    let errors = 0

    for (const contact of contacts) {
      try {
        const accountId = contact.companyname && accountMapping?.get(contact.companyname)
        await this.upsertContact(contact, accountId)
        imported++
      } catch (error) {
        console.error(`Fehler beim Import von Kontakt ${contact.fullname}:`, error)
        errors++
      }
    }

    return { imported, errors }
  }
}

export const dynamics365Service = new Dynamics365Service()

