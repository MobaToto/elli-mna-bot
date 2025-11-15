import { getServices } from '../services/serviceFactory.js'
import { logger } from '../core/logger.js'
import { handleError } from '../core/errors.js'
import type { InvestorSearchCriteria } from '../core/types.js'

export const investorsController = {
  async searchInvestors(targetCompany: string, criteria?: Record<string, any>) {
    try {
      const services = getServices()

      const searchCriteria: InvestorSearchCriteria = {
        targetCompany,
        industries: criteria?.industries,
        investmentSize: criteria?.investmentSize,
        regions: criteria?.regions,
        investmentStage: criteria?.investmentStage,
        excludeCompanies: criteria?.excludeCompanies,
      }

      const investors = await services.investorResearchService.searchInvestors(
        searchCriteria
      )

      // Transformiere zu einfacherem Format für API
      return investors.map((investor) => ({
        accountId: investor.accountId,
        name: investor.name,
        type: investor.type,
        industries: investor.industries,
        investmentSize: investor.investmentSize,
        regions: investor.regions,
        portfolioCompanies: investor.portfolioCompanies,
        investmentFocus: investor.investmentFocus,
        confidence: investor.confidence,
        source: investor.source,
      }))
    } catch (error: any) {
      logger.error('investors-controller', 'Fehler bei Investorensuche', error)
      const elliError = handleError(error)
      throw elliError
    }
  },
}

