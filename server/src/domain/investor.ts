/**
 * Investor Domain Entity
 * 
 * Represents an investor (PE, VC, Strategic, etc.) with mandate and deal history
 */

import { z } from 'zod'
import { InvestorId, InvestorIdSchema } from './valueObjects.js'
import { Money } from './valueObjects.js'
import { Sector, SectorHelper } from './valueObjects.js'
import { InvestmentStage, InvestmentStageHelper } from './valueObjects.js'
import { DataSource, DataSourceSchema } from './company.js'
import { Deal, DealSchema } from './deal.js'

// ============================================================================
// Investment Mandate
// ============================================================================

export const InvestmentMandateSchema = z.object({
  sectors: z.array(z.nativeEnum(Sector)).default([]),
  geographies: z.array(z.string()).default([]),
  ticketSize: z.object({
    min: z.number().min(0),
    max: z.number().min(0),
    currency: z.string().length(3).default('EUR'),
  }),
  stages: z.array(z.nativeEnum(InvestmentStage)).default([]),
  typicalOwnership: z.object({
    min: z.number().min(0).max(100), // percentage
    max: z.number().min(0).max(100),
  }).optional(),
  investmentHorizon: z.number().min(1).optional(), // years
})

export type InvestmentMandateInput = z.infer<typeof InvestmentMandateSchema>

export class InvestmentMandate {
  public readonly sectors: Sector[]
  public readonly geographies: string[]
  public readonly ticketSize: {
    min: number
    max: number
    currency: string
  }
  public readonly stages: InvestmentStage[]
  public readonly typicalOwnership?: {
    min: number
    max: number
  }
  public readonly investmentHorizon?: number

  constructor(input: InvestmentMandateInput) {
    this.sectors = input.sectors || []
    this.geographies = input.geographies || []
    this.ticketSize = {
      min: input.ticketSize.min,
      max: input.ticketSize.max,
      currency: input.ticketSize.currency || 'EUR',
    }
    this.stages = input.stages || []
    this.typicalOwnership = input.typicalOwnership
    this.investmentHorizon = input.investmentHorizon
  }

  /**
   * Checks if mandate includes a specific sector
   */
  includesSector(sector: Sector): boolean {
    return this.sectors.some(s => 
      s === sector || SectorHelper.sectorsOverlap(s, sector)
    )
  }

  /**
   * Checks if mandate includes a specific geography
   */
  includesGeography(country: string): boolean {
    return this.geographies.some(g => 
      g.toLowerCase() === country.toLowerCase() ||
      g.toLowerCase().includes(country.toLowerCase())
    )
  }

  /**
   * Checks if ticket size fits
   */
  ticketSizeFits(amount: number, currency: string = 'EUR'): boolean {
    if (currency !== this.ticketSize.currency) {
      // TODO: Currency conversion
      return false
    }
    return amount >= this.ticketSize.min && amount <= this.ticketSize.max
  }

  /**
   * Gets ticket size as Money range
   */
  getTicketSizeRange(): { min: Money; max: Money } {
    return {
      min: new Money(this.ticketSize.min, this.ticketSize.currency),
      max: new Money(this.ticketSize.max, this.ticketSize.currency),
    }
  }
}

// ============================================================================
// Investor Type
// ============================================================================

export enum InvestorType {
  PRIVATE_EQUITY = 'private_equity',
  VENTURE_CAPITAL = 'venture_capital',
  GROWTH_EQUITY = 'growth_equity',
  STRATEGIC = 'strategic',
  CORPORATE_VC = 'corporate_vc',
  FAMILY_OFFICE = 'family_office',
  HEDGE_FUND = 'hedge_fund',
  SOVEREIGN_WEALTH = 'sovereign_wealth',
}

export class InvestorTypeHelper {
  static getDisplayName(type: InvestorType): string {
    const names: Record<InvestorType, string> = {
      [InvestorType.PRIVATE_EQUITY]: 'Private Equity',
      [InvestorType.VENTURE_CAPITAL]: 'Venture Capital',
      [InvestorType.GROWTH_EQUITY]: 'Growth Equity',
      [InvestorType.STRATEGIC]: 'Strategic Investor',
      [InvestorType.CORPORATE_VC]: 'Corporate VC',
      [InvestorType.FAMILY_OFFICE]: 'Family Office',
      [InvestorType.HEDGE_FUND]: 'Hedge Fund',
      [InvestorType.SOVEREIGN_WEALTH]: 'Sovereign Wealth Fund',
    }
    return names[type] || type
  }

  static isFinancialInvestor(type: InvestorType): boolean {
    return [
      InvestorType.PRIVATE_EQUITY,
      InvestorType.VENTURE_CAPITAL,
      InvestorType.GROWTH_EQUITY,
      InvestorType.HEDGE_FUND,
    ].includes(type)
  }

  static isStrategicInvestor(type: InvestorType): boolean {
    return [
      InvestorType.STRATEGIC,
      InvestorType.CORPORATE_VC,
    ].includes(type)
  }
}

// ============================================================================
// Investor Entity
// ============================================================================

export const InvestorSchema = z.object({
  id: InvestorIdSchema,
  name: z.string().min(1),
  type: z.nativeEnum(InvestorType),
  mandate: InvestmentMandateSchema,
  dealHistory: z.array(DealSchema).default([]),
  sources: z.array(DataSourceSchema).default([]),
  // Additional metadata
  foundedYear: z.number().optional(),
  headquarters: z.string().optional(),
  website: z.string().url().optional(),
  description: z.string().optional(),
})

export type InvestorInput = z.infer<typeof InvestorSchema>

export class Investor {
  public readonly id: InvestorId
  public readonly name: string
  public readonly type: InvestorType
  public readonly mandate: InvestmentMandate
  public readonly dealHistory: Deal[]
  public readonly sources: DataSource[]
  public readonly foundedYear?: number
  public readonly headquarters?: string
  public readonly website?: string
  public readonly description?: string

  constructor(input: InvestorInput) {
    this.id = input.id
    this.name = input.name
    this.type = input.type
    this.mandate = new InvestmentMandate(input.mandate)
    this.dealHistory = (input.dealHistory || []).map(d => new Deal(d))
    this.sources = (input.sources || []).map(s => new DataSource(s))
    this.foundedYear = input.foundedYear
    this.headquarters = input.headquarters
    this.website = input.website
    this.description = input.description
  }

  /**
   * Checks if investor has invested in a specific sector
   */
  hasInvestedInSector(sector: Sector): boolean {
    return this.dealHistory.some(deal => 
      deal.targetSector === sector ||
      (deal.targetSector && SectorHelper.sectorsOverlap(deal.targetSector, sector))
    )
  }

  /**
   * Gets average deal size
   */
  getAverageDealSize(): Money | null {
    const dealsWithSize = this.dealHistory.filter(d => d.dealSize)
    if (dealsWithSize.length === 0) return null
    
    const total = dealsWithSize.reduce((sum, deal) => {
      return sum + (deal.dealSize?.amount || 0)
    }, 0)
    
    const currency = dealsWithSize[0]?.dealSize?.currency || 'EUR'
    return new Money(total / dealsWithSize.length, currency)
  }

  /**
   * Gets recent deals (last N years)
   */
  getRecentDeals(years: number = 3): Deal[] {
    const cutoff = new Date()
    cutoff.setFullYear(cutoff.getFullYear() - years)
    
    return this.dealHistory.filter(deal => 
      deal.closeDate && deal.closeDate >= cutoff
    )
  }

  /**
   * Gets sector focus (map of sector to deal count)
   */
  getSectorFocus(): Map<Sector, number> {
    const sectorCounts = new Map<Sector, number>()
    
    this.dealHistory.forEach(deal => {
      if (deal.targetSector) {
        sectorCounts.set(
          deal.targetSector,
          (sectorCounts.get(deal.targetSector) || 0) + 1
        )
      }
    })
    
    return sectorCounts
  }

  /**
   * Gets top sectors by deal count
   */
  getTopSectors(limit: number = 3): Array<{ sector: Sector; count: number }> {
    const focus = this.getSectorFocus()
    return Array.from(focus.entries())
      .map(([sector, count]) => ({ sector, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
  }

  /**
   * Checks if investor is active (deals in last 2 years)
   */
  isActive(): boolean {
    const recentDeals = this.getRecentDeals(2)
    return recentDeals.length > 0
  }

  /**
   * Gets total capital deployed
   */
  getTotalCapitalDeployed(): Money | null {
    const dealsWithSize = this.dealHistory.filter(d => d.dealSize)
    if (dealsWithSize.length === 0) return null
    
    const total = dealsWithSize.reduce((sum, deal) => {
      return sum + (deal.dealSize?.amount || 0)
    }, 0)
    
    const currency = dealsWithSize[0]?.dealSize?.currency || 'EUR'
    return new Money(total, currency)
  }

  /**
   * Gets deal count by stage
   */
  getDealCountByStage(): Map<InvestmentStage, number> {
    const stageCounts = new Map<InvestmentStage, number>()
    
    this.dealHistory.forEach(deal => {
      if (deal.stage) {
        stageCounts.set(
          deal.stage,
          (stageCounts.get(deal.stage) || 0) + 1
        )
      }
    })
    
    return stageCounts
  }

  /**
   * Checks if investor typically invests in a specific stage
   */
  typicallyInvestsInStage(stage: InvestmentStage): boolean {
    const stageCounts = this.getDealCountByStage()
    const count = stageCounts.get(stage) || 0
    const total = this.dealHistory.length
    
    if (total === 0) return false
    
    // Consider it typical if >20% of deals are in this stage
    return (count / total) > 0.2
  }
}

