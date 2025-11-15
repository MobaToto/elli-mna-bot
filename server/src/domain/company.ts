/**
 * Company Domain Entity
 * 
 * Represents a company with all its attributes and business logic
 */

import { z } from 'zod'
import { CompanyId, CompanyIdSchema } from './valueObjects.js'
import { Address, AddressSchema } from './valueObjects.js'
import { Money } from './valueObjects.js'
import { Sector, SectorHelper } from './valueObjects.js'
import { LegalForm, LegalFormHelper } from './valueObjects.js'

// ============================================================================
// Company Identifiers
// ============================================================================

export const CompanyIdentifiersSchema = z.object({
  orbisId: z.string().optional(),
  dunsNumber: z.string().optional(),
  registrationNumber: z.string().optional(),
  vatNumber: z.string().optional(),
  taxId: z.string().optional(),
  lei: z.string().optional(), // Legal Entity Identifier
})

export type CompanyIdentifiersInput = z.infer<typeof CompanyIdentifiersSchema>

export class CompanyIdentifiers {
  public readonly orbisId?: string
  public readonly dunsNumber?: string
  public readonly registrationNumber?: string
  public readonly vatNumber?: string
  public readonly taxId?: string
  public readonly lei?: string

  constructor(input: CompanyIdentifiersInput) {
    this.orbisId = input.orbisId
    this.dunsNumber = input.dunsNumber
    this.registrationNumber = input.registrationNumber
    this.vatNumber = input.vatNumber
    this.taxId = input.taxId
    this.lei = input.lei
  }

  /**
   * Checks if company has sufficient identifiers for entity resolution
   */
  hasSufficientIdentifiers(): boolean {
    return !!(
      this.orbisId ||
      this.dunsNumber ||
      (this.registrationNumber && this.vatNumber)
    )
  }

  /**
   * Gets primary identifier (most reliable)
   */
  getPrimaryIdentifier(): { type: string; value: string } | null {
    if (this.orbisId) return { type: 'orbis', value: this.orbisId }
    if (this.dunsNumber) return { type: 'duns', value: this.dunsNumber }
    if (this.registrationNumber) return { type: 'registration', value: this.registrationNumber }
    return null
  }
}

// ============================================================================
// Business Model
// ============================================================================

export const BusinessModelSchema = z.object({
  products: z.array(z.string()).default([]),
  services: z.array(z.string()).default([]),
  targetCustomers: z.array(z.string()).default([]),
  valueProposition: z.string().default(''),
  geographies: z.array(z.string()).default([]),
  primarySector: z.nativeEnum(Sector).optional(),
  businessModelType: z.enum(['b2b', 'b2c', 'b2b2c', 'marketplace', 'saas', 'other']).optional(),
})

export type BusinessModelInput = z.infer<typeof BusinessModelSchema>

export class BusinessModel {
  public readonly products: string[]
  public readonly services: string[]
  public readonly targetCustomers: string[]
  public readonly valueProposition: string
  public readonly geographies: string[]
  public readonly primarySector?: Sector
  public readonly businessModelType?: 'b2b' | 'b2c' | 'b2b2c' | 'marketplace' | 'saas' | 'other'

  constructor(input: BusinessModelInput) {
    this.products = input.products || []
    this.services = input.services || []
    this.targetCustomers = input.targetCustomers || []
    this.valueProposition = input.valueProposition || ''
    this.geographies = input.geographies || []
    this.primarySector = input.primarySector
    this.businessModelType = input.businessModelType
  }

  /**
   * Checks if business model is B2B
   */
  isB2B(): boolean {
    return this.businessModelType === 'b2b' || this.businessModelType === 'b2b2c'
  }

  /**
   * Checks if business model is SaaS
   */
  isSaaS(): boolean {
    return this.businessModelType === 'saas' || 
           this.products.some(p => p.toLowerCase().includes('saas') || p.toLowerCase().includes('software'))
  }

  /**
   * Gets primary sector display name
   */
  getPrimarySectorName(): string | null {
    return this.primarySector ? SectorHelper.getDisplayName(this.primarySector) : null
  }
}

// ============================================================================
// Financial Data
// ============================================================================

export const FinancialDataSchema = z.object({
  revenue: z.number().optional(),
  ebitda: z.number().optional(),
  netIncome: z.number().optional(),
  totalAssets: z.number().optional(),
  totalDebt: z.number().optional(),
  equity: z.number().optional(),
  cash: z.number().optional(),
  employees: z.number().optional(),
  currency: z.string().length(3).default('EUR'),
  period: z.object({
    year: z.number(),
    quarter: z.number().min(1).max(4).optional(),
    type: z.enum(['annual', 'quarterly', 'ltm']).default('annual'),
  }),
  // Ratios
  ebitdaMargin: z.number().optional(),
  netMargin: z.number().optional(),
  debtToEquity: z.number().optional(),
  // Growth rates
  revenueGrowth: z.number().optional(),
  ebitdaGrowth: z.number().optional(),
})

export type FinancialDataInput = z.infer<typeof FinancialDataSchema>

export class FinancialData {
  public readonly revenue?: number
  public readonly ebitda?: number
  public readonly netIncome?: number
  public readonly totalAssets?: number
  public readonly totalDebt?: number
  public readonly equity?: number
  public readonly cash?: number
  public readonly employees?: number
  public readonly currency: string
  public readonly period: {
    year: number
    quarter?: number
    type: 'annual' | 'quarterly' | 'ltm'
  }
  public readonly ebitdaMargin?: number
  public readonly netMargin?: number
  public readonly debtToEquity?: number
  public readonly revenueGrowth?: number
  public readonly ebitdaGrowth?: number

  constructor(input: FinancialDataInput) {
    this.revenue = input.revenue
    this.ebitda = input.ebitda
    this.netIncome = input.netIncome
    this.totalAssets = input.totalAssets
    this.totalDebt = input.totalDebt
    this.equity = input.equity
    this.cash = input.cash
    this.employees = input.employees
    this.currency = input.currency || 'EUR'
    this.period = input.period
    this.ebitdaMargin = input.ebitdaMargin
    this.netMargin = input.netMargin
    this.debtToEquity = input.debtToEquity
    this.revenueGrowth = input.revenueGrowth
    this.ebitdaGrowth = input.ebitdaGrowth
  }

  /**
   * Gets revenue as Money object
   */
  getRevenue(): Money | null {
    return this.revenue ? new Money(this.revenue, this.currency) : null
  }

  /**
   * Gets EBITDA as Money object
   */
  getEBITDA(): Money | null {
    return this.ebitda ? new Money(this.ebitda, this.currency) : null
  }

  /**
   * Calculates EBITDA margin if not provided
   */
  calculateEBITDAMargin(): number | null {
    if (this.ebitdaMargin !== undefined) return this.ebitdaMargin
    if (this.revenue && this.ebitda) {
      return this.ebitda / this.revenue
    }
    return null
  }

  /**
   * Calculates net margin if not provided
   */
  calculateNetMargin(): number | null {
    if (this.netMargin !== undefined) return this.netMargin
    if (this.revenue && this.netIncome) {
      return this.netIncome / this.revenue
    }
    return null
  }

  /**
   * Checks if financial data is complete
   */
  isComplete(): boolean {
    return !!(
      this.revenue &&
      this.ebitda &&
      this.netIncome &&
      this.totalAssets &&
      this.employees
    )
  }

  /**
   * Gets revenue range with uncertainty margin
   */
  getRevenueRange(margin: number = 0.1): { min: number; max: number } | null {
    if (!this.revenue) return null
    return {
      min: this.revenue * (1 - margin),
      max: this.revenue * (1 + margin),
    }
  }
}

// ============================================================================
// Ownership Structure
// ============================================================================

export const OwnershipStructureSchema = z.object({
  type: z.enum(['public', 'private', 'subsidiary', 'joint_venture']),
  beneficialOwners: z.array(z.object({
    name: z.string(),
    stake: z.number().min(0).max(100), // percentage
    type: z.enum(['individual', 'company', 'fund', 'family', 'other']).optional(),
  })).default([]),
  parentCompany: z.string().optional(),
  subsidiaries: z.array(z.string()).default([]), // Company IDs
  totalOwnership: z.number().min(0).max(100).optional(), // For subsidiaries
})

export type OwnershipStructureInput = z.infer<typeof OwnershipStructureSchema>

export class OwnershipStructure {
  public readonly type: 'public' | 'private' | 'subsidiary' | 'joint_venture'
  public readonly beneficialOwners: Array<{
    name: string
    stake: number
    type?: 'individual' | 'company' | 'fund' | 'family' | 'other'
  }>
  public readonly parentCompany?: string
  public readonly subsidiaries: string[]
  public readonly totalOwnership?: number

  constructor(input: OwnershipStructureInput) {
    this.type = input.type
    this.beneficialOwners = input.beneficialOwners || []
    this.parentCompany = input.parentCompany
    this.subsidiaries = input.subsidiaries || []
    this.totalOwnership = input.totalOwnership
  }

  /**
   * Checks if company is publicly listed
   */
  isPublic(): boolean {
    return this.type === 'public'
  }

  /**
   * Checks if company is a subsidiary
   */
  isSubsidiary(): boolean {
    return this.type === 'subsidiary' && !!this.parentCompany
  }

  /**
   * Gets total ownership stake accounted for
   */
  getAccountedOwnership(): number {
    return this.beneficialOwners.reduce((sum, owner) => sum + owner.stake, 0)
  }

  /**
   * Checks if ownership is fully accounted for
   */
  isFullyAccounted(): boolean {
    const accounted = this.getAccountedOwnership()
    return accounted >= 95 // Allow for rounding
  }
}

// ============================================================================
// Data Source
// ============================================================================

export const DataSourceSchema = z.object({
  provider: z.enum(['orbis', 'capitaliq', 'pitchbook', 'website', 'dynamics365', 'manual']),
  entity: z.string(), // Company ID, Deal ID, etc.
  timestamp: z.date(),
  confidence: z.number().min(0).max(1),
  dataQuality: z.enum(['high', 'medium', 'low']),
  fields: z.array(z.string()), // Which fields came from this source
})

export type DataSourceInput = z.infer<typeof DataSourceSchema>

export class DataSource {
  public readonly provider: 'orbis' | 'capitaliq' | 'pitchbook' | 'website' | 'dynamics365' | 'manual'
  public readonly entity: string
  public readonly timestamp: Date
  public readonly confidence: number
  public readonly dataQuality: 'high' | 'medium' | 'low'
  public readonly fields: string[]

  constructor(input: DataSourceInput) {
    this.provider = input.provider
    this.entity = input.entity
    this.timestamp = input.timestamp
    this.confidence = input.confidence
    this.dataQuality = input.dataQuality
    this.fields = input.fields || []
  }

  /**
   * Formats source for display
   */
  format(): string {
    return `${this.provider}: ${this.entity} (${this.dataQuality})`
  }
}

// ============================================================================
// Company Entity
// ============================================================================

export const CompanySchema = z.object({
  id: CompanyIdSchema,
  legalName: z.string().min(1),
  tradingName: z.string().optional(),
  legalForm: z.nativeEnum(LegalForm),
  headquarters: AddressSchema,
  identifiers: CompanyIdentifiersSchema,
  businessModel: BusinessModelSchema,
  financials: FinancialDataSchema.optional(),
  ownership: OwnershipStructureSchema.optional(),
  website: z.string().url().optional(),
  sources: z.array(DataSourceSchema).default([]),
})

export type CompanyInput = z.infer<typeof CompanySchema>

export class Company {
  public readonly id: CompanyId
  public readonly legalName: string
  public readonly tradingName?: string
  public readonly legalForm: LegalForm
  public readonly headquarters: Address
  public readonly identifiers: CompanyIdentifiers
  public readonly businessModel: BusinessModel
  public readonly financials?: FinancialData
  public readonly ownership?: OwnershipStructure
  public readonly website?: string
  public readonly sources: DataSource[]

  constructor(input: CompanyInput) {
    this.id = input.id
    this.legalName = input.legalName
    this.tradingName = input.tradingName
    this.legalForm = input.legalForm
    this.headquarters = new Address(input.headquarters)
    this.identifiers = new CompanyIdentifiers(input.identifiers)
    this.businessModel = new BusinessModel(input.businessModel)
    this.financials = input.financials ? new FinancialData(input.financials) : undefined
    this.ownership = input.ownership ? new OwnershipStructure(input.ownership) : undefined
    this.website = input.website
    this.sources = (input.sources || []).map(s => new DataSource(s))
  }

  /**
   * Gets display name (trading name or legal name)
   */
  getDisplayName(): string {
    return this.tradingName || this.legalName
  }

  /**
   * Checks if company is publicly listed
   */
  isPublicCompany(): boolean {
    return LegalFormHelper.isPublicCompany(this.legalForm) ||
           (this.ownership?.isPublic() ?? false)
  }

  /**
   * Checks if company has complete financial data
   */
  hasCompleteFinancials(): boolean {
    return this.financials?.isComplete() ?? false
  }

  /**
   * Gets revenue range with uncertainty margin
   */
  getRevenueRange(margin: number = 0.1): { min: number; max: number } | null {
    return this.financials?.getRevenueRange(margin) ?? null
  }

  /**
   * Gets primary sector display name
   */
  getPrimarySectorName(): string | null {
    return this.businessModel.getPrimarySectorName()
  }

  /**
   * Checks if company is in a specific sector
   */
  isInSector(sector: Sector): boolean {
    return this.businessModel.primarySector === sector ||
           (this.businessModel.primarySector !== undefined &&
            SectorHelper.sectorsOverlap(this.businessModel.primarySector, sector))
  }

  /**
   * Gets data quality score (0-100)
   */
  getDataQualityScore(): number {
    let score = 0
    
    // Identifiers (30 points)
    if (this.identifiers.hasSufficientIdentifiers()) score += 30
    
    // Financials (30 points)
    if (this.financials?.isComplete()) score += 30
    else if (this.financials) score += 15
    
    // Business model (20 points)
    if (this.businessModel.valueProposition) score += 10
    if (this.businessModel.products.length > 0 || this.businessModel.services.length > 0) score += 10
    
    // Ownership (10 points)
    if (this.ownership) score += 10
    
    // Sources (10 points)
    if (this.sources.length > 0) {
      const avgConfidence = this.sources.reduce((sum, s) => sum + s.confidence, 0) / this.sources.length
      score += avgConfidence * 10
    }
    
    return Math.min(score, 100)
  }

  /**
   * Gets all data sources formatted
   */
  getSourcesFormatted(): string[] {
    return this.sources.map(s => s.format())
  }
}

