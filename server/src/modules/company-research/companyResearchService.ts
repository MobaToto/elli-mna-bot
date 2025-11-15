/**
 * Company Research Service Module
 * 
 * Verantwortlich für:
 * - Firmenrecherche im Web
 * - Google Custom Search Integration
 * - Datenvalidierung und -bereinigung
 * - Ergebnis-Ranking
 */

import type {
  ICompanyResearchService,
  IWebCrawlerService,
} from '../../core/interfaces.js'
import type {
  CompanySearchCriteria,
  CompanySearchResult,
  ContactSearchResult,
} from '../../core/types.js'
import { logger } from '../../core/logger.js'
import { CompanyResearchError, ValidationError } from '../../core/errors.js'

export class CompanyResearchService implements ICompanyResearchService {
  constructor(private webCrawlerService: IWebCrawlerService) {}

  async researchCompanies(
    criteria: CompanySearchCriteria
  ): Promise<CompanySearchResult[]> {
    try {
      logger.info('company-research', 'Starte Firmenrecherche', { criteria })

      // Validiere Kriterien
      const validation = this.validateCriteria(criteria)
      if (!validation.valid) {
        throw new ValidationError(
          `Ungültige Suchkriterien: ${validation.errors.join(', ')}`,
          undefined,
          { errors: validation.errors }
        )
      }

      // Führe Recherche durch
      const results = await this.webCrawlerService.researchCompanies(
        criteria.query,
        {
          industry: criteria.industry,
          location: criteria.location,
          size: criteria.size,
          keywords: criteria.keywords,
          excludeKeywords: criteria.excludeKeywords,
        }
      )

      // Transformiere zu CompanySearchResult mit IDs
      const companies: CompanySearchResult[] = results.map((result, index) => ({
        id: this.generateCompanyId(result.name, index),
        name: result.name,
        website: result.website,
        industry: result.industry || criteria.industry,
        location: result.location || criteria.location,
        description: result.description,
        employees: result.employees,
        revenue: result.revenue,
        contacts: result.contacts || [],
        sources: result.sources,
        confidence: result.confidence,
        metadata: {
          originalQuery: criteria.query,
          searchTimestamp: new Date(),
        },
      }))

      // Sortiere nach Confidence
      companies.sort((a, b) => (b.confidence || 0) - (a.confidence || 0))

      logger.info('company-research', 'Firmenrecherche abgeschlossen', {
        count: companies.length,
        query: criteria.query,
      })

      return companies
    } catch (error: any) {
      logger.error('company-research', 'Fehler bei Firmenrecherche', error)

      if (error instanceof ValidationError) {
        throw error
      }

      throw new CompanyResearchError('Fehler bei der Firmenrecherche', {
        originalError: error.message,
        criteria,
      })
    }
  }

  async getCompanyDetails(companyId: string): Promise<CompanySearchResult | null> {
    try {
      logger.debug('company-research', 'Hole Firmendetails', { companyId })

      // TODO: Implementiere Detail-Abfrage
      // Extrahiere Firmenname aus ID oder speichere Mapping
      // const company = await this.webCrawlerService.getCompanyDetails(companyName)

      return null
    } catch (error: any) {
      logger.error('company-research', 'Fehler beim Abrufen von Firmendetails', error)
      throw new CompanyResearchError('Fehler beim Abrufen von Firmendetails', {
        companyId,
        originalError: error.message,
      })
    }
  }

  async findContactsForCompany(
    companyName: string,
    filters?: {
      titles?: string[]
      departments?: string[]
    }
  ): Promise<ContactSearchResult[]> {
    try {
      logger.info('company-research', 'Suche Kontakte für Firma', {
        companyName,
        filters,
      })

      const contacts = await this.webCrawlerService.findContactsForCompany(
        companyName,
        filters
      )

      logger.info('company-research', 'Kontaktrecherche abgeschlossen', {
        companyName,
        count: contacts?.length || 0,
      })

      return contacts || []
    } catch (error: any) {
      logger.error('company-research', 'Fehler bei Kontaktrecherche', error)
      throw new CompanyResearchError('Fehler bei der Kontaktrecherche', {
        companyName,
        originalError: error.message,
      })
    }
  }

  validateCriteria(criteria: CompanySearchCriteria): {
    valid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    // Query muss vorhanden sein
    if (!criteria.query || criteria.query.trim().length === 0) {
      errors.push('Suchanfrage (query) ist erforderlich')
    }

    // Query darf nicht zu kurz sein
    if (criteria.query && criteria.query.trim().length < 2) {
      errors.push('Suchanfrage muss mindestens 2 Zeichen lang sein')
    }

    // Size Validierung
    if (criteria.size) {
      if (criteria.size.min !== undefined && criteria.size.min < 0) {
        errors.push('Minimale Firmengröße muss positiv sein')
      }
      if (criteria.size.max !== undefined && criteria.size.max < 0) {
        errors.push('Maximale Firmengröße muss positiv sein')
      }
      if (
        criteria.size.min !== undefined &&
        criteria.size.max !== undefined &&
        criteria.size.min > criteria.size.max
      ) {
        errors.push('Minimale Firmengröße muss kleiner oder gleich maximaler Größe sein')
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private generateCompanyId(name: string, index: number): string {
    const sanitized = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .substring(0, 50)
    return `company-${sanitized}-${Date.now()}-${index}`
  }
}

