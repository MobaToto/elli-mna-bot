/**
 * Investor Research Service Module
 * 
 * Verantwortlich für:
 * - Strategische Investoren-Suche
 * - Dynamics 365 Datenabfrage
 * - Investor-Profile Matching
 */

import type {
  IInvestorResearchService,
  IDynamics365Service,
} from '../../core/interfaces.js'
import type {
  InvestorSearchCriteria,
  InvestorProfile,
} from '../../core/types.js'
import { logger } from '../../core/logger.js'
import { InvestorResearchError, ValidationError } from '../../core/errors.js'

export class InvestorResearchService implements IInvestorResearchService {
  constructor(private dynamics365Service: IDynamics365Service) {}

  async searchInvestors(
    criteria: InvestorSearchCriteria
  ): Promise<InvestorProfile[]> {
    try {
      logger.info('investor-research', 'Starte Investorensuche', { criteria })

      // Validiere Kriterien
      const validation = this.validateCriteria(criteria)
      if (!validation.valid) {
        throw new ValidationError(
          `Ungültige Suchkriterien: ${validation.errors.join(', ')}`,
          undefined,
          { errors: validation.errors }
        )
      }

      // Führe Suche in Dynamics 365 durch
      const investors = await this.dynamics365Service.findStrategicInvestors(
        criteria.targetCompany || '',
        {
          industries: criteria.industries,
          investmentSize: criteria.investmentSize,
          regions: criteria.regions,
        }
      )

      // Transformiere zu InvestorProfile
      const profiles: InvestorProfile[] = investors.map((investor) => ({
        accountId: investor.accountid,
        name: investor.name,
        type: this.determineInvestorType(investor),
        industries: investor.industries || [],
        investmentSize: investor.investmentSize || { min: 0, max: 0 },
        regions: investor.regions || [],
        portfolioCompanies: investor.portfolioCompanies,
        investmentFocus: investor.investmentFocus,
        confidence: this.calculateConfidence(investor, criteria),
        source: 'dynamics365',
      }))

      logger.info('investor-research', 'Investorensuche abgeschlossen', {
        count: profiles.length,
      })

      return profiles
    } catch (error: any) {
      logger.error('investor-research', 'Fehler bei Investorensuche', error)
      
      if (error instanceof ValidationError) {
        throw error
      }
      
      throw new InvestorResearchError('Fehler bei der Investorensuche', {
        originalError: error.message,
        criteria,
      })
    }
  }

  async getInvestorDetails(accountId: string): Promise<InvestorProfile | null> {
    try {
      logger.debug('investor-research', 'Hole Investor-Details', { accountId })

      // TODO: Implementiere Detail-Abfrage
      // const account = await this.dynamics365Service.getAccount(accountId)
      // const contacts = await this.dynamics365Service.getContactsForAccount(accountId)

      return null
    } catch (error: any) {
      logger.error('investor-research', 'Fehler beim Abrufen von Investor-Details', error)
      throw new InvestorResearchError('Fehler beim Abrufen von Investor-Details', {
        accountId,
        originalError: error.message,
      })
    }
  }

  validateCriteria(criteria: InvestorSearchCriteria): {
    valid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    // Mindestens ein Kriterium muss gesetzt sein
    if (
      !criteria.targetCompany &&
      !criteria.industries?.length &&
      !criteria.regions?.length
    ) {
      errors.push('Mindestens ein Suchkriterium muss angegeben werden (targetCompany, industries oder regions)')
    }

    // Investment Size Validierung
    if (criteria.investmentSize) {
      if (
        criteria.investmentSize.min < 0 ||
        criteria.investmentSize.max < 0
      ) {
        errors.push('Investment Size muss positiv sein')
      }
      if (
        criteria.investmentSize.min > criteria.investmentSize.max
      ) {
        errors.push('Investment Size min muss kleiner oder gleich max sein')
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

  private determineInvestorType(investor: any): 'strategic' | 'financial' | 'corporate' {
    // TODO: Implementiere intelligente Typ-Erkennung basierend auf Daten
    // Für jetzt: Default zu 'strategic'
    return 'strategic'
  }

  private calculateConfidence(
    investor: any,
    criteria: InvestorSearchCriteria
  ): number {
    let confidence = 0.5 // Base confidence

    // Höhere Confidence wenn Branche übereinstimmt
    if (criteria.industries && investor.industries) {
      const matchingIndustries = criteria.industries.filter((ind) =>
        investor.industries.includes(ind)
      )
      confidence += matchingIndustries.length * 0.2
    }

    // Höhere Confidence wenn Region übereinstimmt
    if (criteria.regions && investor.regions) {
      const matchingRegions = criteria.regions.filter((reg) =>
        investor.regions.includes(reg)
      )
      confidence += matchingRegions.length * 0.15
    }

    // Höhere Confidence wenn Investment Size passt
    if (criteria.investmentSize && investor.investmentSize) {
      const sizeMatch = this.checkInvestmentSizeMatch(
        criteria.investmentSize,
        investor.investmentSize
      )
      if (sizeMatch) {
        confidence += 0.15
      }
    }

    return Math.min(confidence, 1.0)
  }

  private checkInvestmentSizeMatch(
    criteria: { min: number; max: number },
    investor: { min: number; max: number }
  ): boolean {
    // Prüfe ob sich die Bereiche überschneiden
    return !(criteria.max < investor.min || criteria.min > investor.max)
  }
}

