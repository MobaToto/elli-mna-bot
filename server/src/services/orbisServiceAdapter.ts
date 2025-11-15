/**
 * Orbis Service Adapter
 * 
 * Wrapper um orbisService, um IOrbisService Interface zu implementieren
 */

import type { IOrbisService } from '../core/interfaces.js'
import { orbisService } from './orbisService.js'
import type { OrbisConfig, OrbisCompanySearchCriteria, OrbisCompany } from './orbisService.js'

export class OrbisServiceAdapter implements IOrbisService {
  async initialize(config: any): Promise<boolean> {
    return await orbisService.initialize(config as OrbisConfig)
  }

  async testConnection(): Promise<boolean> {
    return await orbisService.testConnection()
  }

  async searchCompanies(criteria: OrbisCompanySearchCriteria): Promise<OrbisCompany[]> {
    return await orbisService.searchCompanies(criteria)
  }

  async getCompanyDetails(companyId: string): Promise<OrbisCompany | null> {
    return await orbisService.getCompanyDetails(companyId)
  }

  async getCompanyFinancials(companyId: string, year?: number): Promise<any> {
    return await orbisService.getCompanyFinancials(companyId, year)
  }

  async getOwnershipStructure(companyId: string): Promise<any> {
    return await orbisService.getOwnershipStructure(companyId)
  }
}

