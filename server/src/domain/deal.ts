/**
 * Deal Domain Entity
 * 
 * Represents an M&A, PE, or VC transaction
 */

import { z } from 'zod'
import { DealId, DealIdSchema } from './valueObjects.js'
import { Money, Sector, SectorHelper } from './valueObjects.js'
import { InvestmentStage } from './valueObjects.js'
import { DataSource, DataSourceSchema } from './company.js'

// ============================================================================
// Deal Type
// ============================================================================

export enum DealType {
  M_A = 'm_a', // Merger & Acquisition
  PRIVATE_EQUITY = 'private_equity',
  VENTURE_CAPITAL = 'venture_capital',
  GROWTH_EQUITY = 'growth_equity',
  IPO = 'ipo',
  SPAC = 'spac',
  DIVESTITURE = 'divestiture',
  JOINT_VENTURE = 'joint_venture',
}

export class DealTypeHelper {
  static getDisplayName(type: DealType): string {
    const names: Record<DealType, string> = {
      [DealType.M_A]: 'M&A',
      [DealType.PRIVATE_EQUITY]: 'Private Equity',
      [DealType.VENTURE_CAPITAL]: 'Venture Capital',
      [DealType.GROWTH_EQUITY]: 'Growth Equity',
      [DealType.IPO]: 'IPO',
      [DealType.SPAC]: 'SPAC',
      [DealType.DIVESTITURE]: 'Divestiture',
      [DealType.JOINT_VENTURE]: 'Joint Venture',
    }
    return names[type] || type
  }
}

// ============================================================================
// Deal Parties
// ============================================================================

export const DealPartySchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(['buyer', 'seller', 'target', 'investor', 'advisor']),
  type: z.enum(['company', 'investor', 'individual', 'other']).optional(),
})

export type DealPartyInput = z.infer<typeof DealPartySchema>

export class DealParty {
  public readonly id: string
  public readonly name: string
  public readonly role: 'buyer' | 'seller' | 'target' | 'investor' | 'advisor'
  public readonly type?: 'company' | 'investor' | 'individual' | 'other'

  constructor(input: DealPartyInput) {
    this.id = input.id
    this.name = input.name
    this.role = input.role
    this.type = input.type
  }
}

// ============================================================================
// Deal Valuation
// ============================================================================

export const DealValuationSchema = z.object({
  enterpriseValue: z.number().optional(),
  equityValue: z.number().optional(),
  // Multiples
  revenueMultiple: z.number().optional(),
  ebitdaMultiple: z.number().optional(),
  // Structure
  cash: z.number().optional(),
  debt: z.number().optional(),
  equity: z.number().optional(),
  currency: z.string().length(3).default('EUR'),
})

export type DealValuationInput = z.infer<typeof DealValuationSchema>

export class DealValuation {
  public readonly enterpriseValue?: number
  public readonly equityValue?: number
  public readonly revenueMultiple?: number
  public readonly ebitdaMultiple?: number
  public readonly cash?: number
  public readonly debt?: number
  public readonly equity?: number
  public readonly currency: string

  constructor(input: DealValuationInput) {
    this.enterpriseValue = input.enterpriseValue
    this.equityValue = input.equityValue
    this.revenueMultiple = input.revenueMultiple
    this.ebitdaMultiple = input.ebitdaMultiple
    this.cash = input.cash
    this.debt = input.debt
    this.equity = input.equity
    this.currency = input.currency || 'EUR'
  }

  /**
   * Gets enterprise value as Money
   */
  getEnterpriseValue(): Money | null {
    return this.enterpriseValue 
      ? new Money(this.enterpriseValue, this.currency)
      : null
  }

  /**
   * Gets equity value as Money
   */
  getEquityValue(): Money | null {
    return this.equityValue
      ? new Money(this.equityValue, this.currency)
      : null
  }
}

// ============================================================================
// Deal Entity
// ============================================================================

export const DealSchema = z.object({
  id: DealIdSchema,
  type: z.nativeEnum(DealType),
  dealSize: z.object({
    amount: z.number(),
    currency: z.string().length(3).default('EUR'),
  }).optional(),
  targetSector: z.nativeEnum(Sector).optional(),
  targetCountry: z.string().optional(),
  targetCompany: z.string().optional(), // Company name or ID
  stage: z.nativeEnum(InvestmentStage).optional(),
  closeDate: z.date().optional(),
  announcementDate: z.date().optional(),
  parties: z.array(DealPartySchema).default([]),
  valuation: DealValuationSchema.optional(),
  sources: z.array(DataSourceSchema).default([]),
  // Additional metadata
  status: z.enum(['completed', 'pending', 'cancelled', 'rumored']).default('completed'),
  description: z.string().optional(),
})

export type DealInput = z.infer<typeof DealSchema>

export class Deal {
  public readonly id: DealId
  public readonly type: DealType
  public readonly dealSize?: Money
  public readonly targetSector?: Sector
  public readonly targetCountry?: string
  public readonly targetCompany?: string
  public readonly stage?: InvestmentStage
  public readonly closeDate?: Date
  public readonly announcementDate?: Date
  public readonly parties: DealParty[]
  public readonly valuation?: DealValuation
  public readonly sources: DataSource[]
  public readonly status: 'completed' | 'pending' | 'cancelled' | 'rumored'
  public readonly description?: string

  constructor(input: DealInput) {
    this.id = input.id
    this.type = input.type
    this.dealSize = input.dealSize 
      ? new Money(input.dealSize.amount, input.dealSize.currency)
      : undefined
    this.targetSector = input.targetSector
    this.targetCountry = input.targetCountry
    this.targetCompany = input.targetCompany
    this.stage = input.stage
    this.closeDate = input.closeDate
    this.announcementDate = input.announcementDate
    this.parties = (input.parties || []).map(p => new DealParty(p))
    this.valuation = input.valuation ? new DealValuation(input.valuation) : undefined
    this.sources = (input.sources || []).map(s => new DataSource(s))
    this.status = input.status || 'completed'
    this.description = input.description
  }

  /**
   * Gets buyer from parties
   */
  getBuyer(): DealParty | null {
    return this.parties.find(p => p.role === 'buyer' || p.role === 'investor') || null
  }

  /**
   * Gets seller from parties
   */
  getSeller(): DealParty | null {
    return this.parties.find(p => p.role === 'seller') || null
  }

  /**
   * Gets target from parties
   */
  getTarget(): DealParty | null {
    return this.parties.find(p => p.role === 'target') || null
  }

  /**
   * Gets investors from parties
   */
  getInvestors(): DealParty[] {
    return this.parties.filter(p => p.role === 'investor')
  }

  /**
   * Checks if deal is recent (within last N years)
   */
  isRecent(years: number = 3): boolean {
    if (!this.closeDate) return false
    const cutoff = new Date()
    cutoff.setFullYear(cutoff.getFullYear() - years)
    return this.closeDate >= cutoff
  }

  /**
   * Gets deal age in years
   */
  getAgeInYears(): number | null {
    if (!this.closeDate) return null
    const now = new Date()
    return (now.getTime() - this.closeDate.getTime()) / (1000 * 60 * 60 * 24 * 365)
  }

  /**
   * Checks if deal is similar to a company profile
   */
  isSimilarToCompany(company: {
    sector?: Sector
    revenue?: number
    country?: string
  }): boolean {
    // Sector match
    if (company.sector && this.targetSector) {
      if (company.sector !== this.targetSector &&
          !SectorHelper.sectorsOverlap(company.sector, this.targetSector)) {
        return false
      }
    }
    
    // Country match
    if (company.country && this.targetCountry) {
      if (company.country.toLowerCase() !== this.targetCountry.toLowerCase()) {
        return false
      }
    }
    
    // Size match (if both available)
    if (company.revenue && this.dealSize) {
      const ratio = this.dealSize.amount / company.revenue
      // Consider similar if deal size is 0.5x to 2x company revenue
      if (ratio < 0.5 || ratio > 2.0) {
        return false
      }
    }
    
    return true
  }
}

