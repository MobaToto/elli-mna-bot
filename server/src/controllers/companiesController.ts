import { getServices } from '../services/serviceFactory.js'
import { logger } from '../core/logger.js'
import { handleError } from '../core/errors.js'
import type { CompanySearchCriteria } from '../core/types.js'

export const companiesController = {
  async researchCompanies(query: string, filters?: Record<string, any>) {
    try {
      const services = getServices()

      const searchCriteria: CompanySearchCriteria = {
        query,
        industry: filters?.industry,
        location: filters?.location,
        size: filters?.size,
        keywords: filters?.keywords,
        excludeKeywords: filters?.excludeKeywords,
        filters: filters,
      }

      const companies = await services.companyResearchService.researchCompanies(
        searchCriteria
      )

      // Transformiere zu einfacherem Format für API
      return companies.map((company) => ({
        id: company.id,
        name: company.name,
        industry: company.industry,
        location: company.location,
        website: company.website,
        description: company.description,
        employees: company.employees,
        revenue: company.revenue,
        confidence: company.confidence,
        sources: company.sources,
        contacts: company.contacts,
      }))
    } catch (error: any) {
      logger.error('companies-controller', 'Fehler bei Firmenrecherche', error)
      const elliError = handleError(error)
      throw elliError
    }
  },
}

