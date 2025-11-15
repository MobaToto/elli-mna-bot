/**
 * Dynamics 365 Service Adapter
 * 
 * Wrapper um dynamics365Service, um IDynamics365Service Interface zu implementieren
 */

import type { IDynamics365Service } from '../core/interfaces.js'
import { dynamics365Service } from './dynamics365Service.js'
import type { DynamicsConfig } from './dynamics365Service.js'

export class Dynamics365ServiceAdapter implements IDynamics365Service {
  async initialize(config: any): Promise<boolean> {
    return await dynamics365Service.initialize(config as DynamicsConfig)
  }

  async testConnection(): Promise<boolean> {
    return await dynamics365Service.testConnection()
  }

  async findStrategicInvestors(
    targetCompany: string,
    criteria?: {
      industries?: string[]
      investmentSize?: { min: number; max: number }
      regions?: string[]
    }
  ): Promise<any[]> {
    return await dynamics365Service.findStrategicInvestors(targetCompany, criteria)
  }

  async findAccounts(filter: string): Promise<any[]> {
    // TODO: Implementiere wenn benötigt
    return []
  }

  async upsertAccount(account: any): Promise<any> {
    return await dynamics365Service.upsertAccount(account)
  }

  async upsertContact(contact: any, accountId?: string): Promise<any> {
    return await dynamics365Service.upsertContact(contact, accountId)
  }

  async batchImportAccounts(accounts: any[]): Promise<{ imported: number; errors: number }> {
    return await dynamics365Service.batchImportAccounts(accounts)
  }

  async batchImportContacts(
    contacts: any[],
    accountMapping?: Map<string, string>
  ): Promise<{ imported: number; errors: number }> {
    return await dynamics365Service.batchImportContacts(contacts, accountMapping)
  }
}

