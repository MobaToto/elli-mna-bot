import { getServices } from '../services/serviceFactory.js'
import { logger } from '../core/logger.js'
import { handleError } from '../core/errors.js'
import type { CRMEnrichmentData, CRMAccount, CRMContact } from '../core/types.js'

export const crmController = {
  async enrichCRM(data: any[]) {
    try {
      const services = getServices()

      // Transformiere Daten zu CRMEnrichmentData
      const enrichmentData: CRMEnrichmentData = {
        accounts: [],
        contacts: [],
      }

      for (const item of data) {
        if (item.type === 'company' || item.type === 'account') {
          const account: CRMAccount = {
            name: item.name,
            industryCode: item.industryCode,
            city: item.city,
            country: item.country,
            website: item.website,
            revenue: item.revenue,
            description: item.description,
            metadata: item.metadata,
          }
          enrichmentData.accounts.push(account)
        } else if (item.type === 'contact' || item.type === 'person') {
          const contact: CRMContact = {
            fullName: item.name || `${item.firstName || ''} ${item.lastName || ''}`.trim(),
            email: item.email,
            phone: item.phone,
            title: item.title,
            companyName: item.company,
            metadata: item.metadata,
          }
          enrichmentData.contacts.push(contact)
        }
      }

      // Führe CRM-Anreicherung durch
      const result = await services.crmEnrichmentService.enrichCRM(enrichmentData)

      return {
        imported: result.imported.accounts + result.imported.contacts,
        errors: result.errors.accounts + result.errors.contacts,
        details: {
          accounts: {
            imported: result.imported.accounts,
            errors: result.errors.accounts,
          },
          contacts: {
            imported: result.imported.contacts,
            errors: result.errors.contacts,
          },
          duplicates: result.duplicates,
          errorDetails: result.errors.details,
        },
      }
    } catch (error: any) {
      logger.error('crm-controller', 'Fehler beim CRM-Import', error)
      const elliError = handleError(error)
      throw elliError
    }
  },
}

