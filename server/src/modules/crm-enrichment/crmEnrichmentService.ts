/**
 * CRM Enrichment Service Module
 * 
 * Verantwortlich für:
 * - Datenimport in Dynamics 365
 * - Duplikatserkennung
 * - Datenvalidierung vor Import
 * - Batch-Processing
 */

import type {
  ICRMEnrichmentService,
  IDynamics365Service,
} from '../../core/interfaces.js'
import type {
  CRMEnrichmentData,
  CRMEnrichmentResult,
  CRMAccount,
  CRMContact,
  ErrorDetail,
} from '../../core/types.js'
import { logger } from '../../core/logger.js'
import { CRMEnrichmentError, ValidationError } from '../../core/errors.js'

export class CRMEnrichmentService implements ICRMEnrichmentService {
  constructor(private dynamics365Service: IDynamics365Service) {}

  async enrichCRM(data: CRMEnrichmentData): Promise<CRMEnrichmentResult> {
    try {
      logger.info('crm-enrichment', 'Starte CRM-Anreicherung', {
        accounts: data.accounts.length,
        contacts: data.contacts.length,
      })

      // Validiere Daten
      const validation = await this.validateData(data)
      if (!validation.valid) {
        throw new ValidationError(
          `Ungültige Daten: ${validation.errors.join(', ')}`,
          undefined,
          { errors: validation.errors, warnings: validation.warnings }
        )
      }

      // Prüfe auf Duplikate
      const duplicates = await this.checkDuplicates(data)
      logger.info('crm-enrichment', 'Duplikate gefunden', {
        accounts: duplicates.accounts.length,
        contacts: duplicates.contacts.length,
      })

      // Filtere Duplikate heraus
      const filteredData = this.filterDuplicates(data, duplicates)

      // Importiere Accounts
      const accountResults = await this.importAccounts(filteredData.accounts)
      
      // Erstelle Account-Mapping für Contacts
      const accountMapping = await this.createAccountMapping(
        filteredData.accounts,
        accountResults
      )

      // Importiere Contacts
      const contactResults = await this.importContacts(
        filteredData.contacts,
        accountMapping
      )

      const result: CRMEnrichmentResult = {
        imported: {
          accounts: accountResults.imported,
          contacts: contactResults.imported,
        },
        errors: {
          accounts: accountResults.errors,
          contacts: contactResults.errors,
          details: [
            ...accountResults.errorDetails,
            ...contactResults.errorDetails,
          ],
        },
        duplicates: {
          accounts: duplicates.accounts.length,
          contacts: duplicates.contacts.length,
        },
      }

      logger.info('crm-enrichment', 'CRM-Anreicherung abgeschlossen', {
        imported: result.imported,
        errors: result.errors,
        duplicates: result.duplicates,
      })

      return result
    } catch (error: any) {
      logger.error('crm-enrichment', 'Fehler bei CRM-Anreicherung', error)

      if (error instanceof ValidationError) {
        throw error
      }

      throw new CRMEnrichmentError('Fehler bei der CRM-Anreicherung', {
        originalError: error.message,
        dataCount: data.accounts.length + data.contacts.length,
      })
    }
  }

  async validateData(data: CRMEnrichmentData): Promise<{
    valid: boolean
    errors: string[]
    warnings: string[]
  }> {
    const errors: string[] = []
    const warnings: string[] = []

    // Validiere Accounts
    data.accounts.forEach((account, index) => {
      if (!account.name || account.name.trim().length === 0) {
        errors.push(`Account ${index + 1}: Name ist erforderlich`)
      }
      if (account.name && account.name.length > 160) {
        warnings.push(`Account ${index + 1}: Name ist sehr lang (${account.name.length} Zeichen)`)
      }
      if (account.website && !this.isValidUrl(account.website)) {
        warnings.push(`Account ${index + 1}: Website-URL scheint ungültig zu sein`)
      }
    })

    // Validiere Contacts
    data.contacts.forEach((contact, index) => {
      if (!contact.fullName || contact.fullName.trim().length === 0) {
        errors.push(`Contact ${index + 1}: Name ist erforderlich`)
      }
      if (contact.email && !this.isValidEmail(contact.email)) {
        errors.push(`Contact ${index + 1}: E-Mail-Adresse ist ungültig`)
      }
      if (contact.phone && !this.isValidPhone(contact.phone)) {
        warnings.push(`Contact ${index + 1}: Telefonnummer scheint ungültig zu sein`)
      }
    })

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    }
  }

  async checkDuplicates(data: CRMEnrichmentData): Promise<{
    accounts: string[]
    contacts: string[]
  }> {
    const duplicateAccounts: string[] = []
    const duplicateContacts: string[] = []

    // Prüfe Accounts auf Duplikate
    const accountNames = new Set<string>()
    data.accounts.forEach((account) => {
      const normalizedName = this.normalizeName(account.name)
      if (accountNames.has(normalizedName)) {
        duplicateAccounts.push(account.name)
      } else {
        accountNames.add(normalizedName)
      }
    })

    // Prüfe Contacts auf Duplikate (basierend auf E-Mail)
    const contactEmails = new Set<string>()
    data.contacts.forEach((contact) => {
      if (contact.email) {
        const normalizedEmail = contact.email.toLowerCase().trim()
        if (contactEmails.has(normalizedEmail)) {
          duplicateContacts.push(contact.email)
        } else {
          contactEmails.add(normalizedEmail)
        }
      }
    })

    return {
      accounts: duplicateAccounts,
      contacts: duplicateContacts,
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private async importAccounts(
    accounts: CRMAccount[]
  ): Promise<{
    imported: number
    errors: number
    errorDetails: ErrorDetail[]
  }> {
    let imported = 0
    let errors = 0
    const errorDetails: ErrorDetail[] = []

    for (const account of accounts) {
      try {
        const dynamicsAccount = this.transformToDynamicsAccount(account)
        await this.dynamics365Service.upsertAccount(dynamicsAccount)
        imported++
      } catch (error: any) {
        errors++
        errorDetails.push({
          type: 'account',
          data: account,
          error: error.message || 'Unbekannter Fehler',
        })
        logger.warn('crm-enrichment', 'Fehler beim Import von Account', {
          account: account.name,
          error: error.message,
        })
      }
    }

    return { imported, errors, errorDetails }
  }

  private async importContacts(
    contacts: CRMContact[],
    accountMapping: Map<string, string>
  ): Promise<{
    imported: number
    errors: number
    errorDetails: ErrorDetail[]
  }> {
    let imported = 0
    let errors = 0
    const errorDetails: ErrorDetail[] = []

    for (const contact of contacts) {
      try {
        const dynamicsContact = this.transformToDynamicsContact(contact)
        const accountId = contact.companyName
          ? accountMapping.get(contact.companyName)
          : undefined
        await this.dynamics365Service.upsertContact(dynamicsContact, accountId)
        imported++
      } catch (error: any) {
        errors++
        errorDetails.push({
          type: 'contact',
          data: contact,
          error: error.message || 'Unbekannter Fehler',
        })
        logger.warn('crm-enrichment', 'Fehler beim Import von Contact', {
          contact: contact.fullName,
          error: error.message,
        })
      }
    }

    return { imported, errors, errorDetails }
  }

  private async createAccountMapping(
    accounts: CRMAccount[],
    results: { imported: number; errors: number; errorDetails: ErrorDetail[] }
  ): Promise<Map<string, string>> {
    const mapping = new Map<string, string>()

    // TODO: Implementiere korrektes Mapping
    // Für jetzt: Placeholder
    accounts.forEach((account) => {
      if (account.name) {
        // In Produktion: Hole Account-ID nach Import
        mapping.set(account.name, '')
      }
    })

    return mapping
  }

  private filterDuplicates(
    data: CRMEnrichmentData,
    duplicates: { accounts: string[]; contacts: string[] }
  ): CRMEnrichmentData {
    const duplicateAccountNames = new Set(
      duplicates.accounts.map((name) => this.normalizeName(name))
    )
    const duplicateContactEmails = new Set(
      duplicates.contacts.map((email) => email.toLowerCase().trim())
    )

    return {
      accounts: data.accounts.filter(
        (account) => !duplicateAccountNames.has(this.normalizeName(account.name))
      ),
      contacts: data.contacts.filter(
        (contact) =>
          !contact.email ||
          !duplicateContactEmails.has(contact.email.toLowerCase().trim())
      ),
    }
  }

  private transformToDynamicsAccount(account: CRMAccount): any {
    return {
      name: account.name,
      industrycode: account.industryCode,
      address1_city: account.city,
      address1_country: account.country,
      websiteurl: account.website,
      revenue: account.revenue,
      description: account.description,
    }
  }

  private transformToDynamicsContact(contact: CRMContact): any {
    return {
      fullname: contact.fullName,
      emailaddress1: contact.email,
      telephone1: contact.phone,
      jobtitle: contact.title,
      companyname: contact.companyName,
    }
  }

  private normalizeName(name: string): string {
    return name.toLowerCase().trim().replace(/\s+/g, ' ')
  }

  private isValidUrl(url: string): boolean {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  private isValidPhone(phone: string): boolean {
    // Einfache Validierung - kann erweitert werden
    const phoneRegex = /^[\d\s\-\+\(\)]+$/
    return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 6
  }
}

