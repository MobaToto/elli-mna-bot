/**
 * Domain Value Objects
 * 
 * Immutable value objects for the domain model
 */

import { z } from 'zod'

// ============================================================================
// Branded Types for IDs
// ============================================================================

export const CompanyIdSchema = z.string().min(1).brand<'CompanyId'>()
export type CompanyId = z.infer<typeof CompanyIdSchema>

export const InvestorIdSchema = z.string().min(1).brand<'InvestorId'>()
export type InvestorId = z.infer<typeof InvestorIdSchema>

export const DealIdSchema = z.string().min(1).brand<'DealId'>()
export type DealId = z.infer<typeof DealIdSchema>

export const ContactIdSchema = z.string().min(1).brand<'ContactId'>()
export type ContactId = z.infer<typeof ContactIdSchema>

// Factory functions for IDs
export const CompanyId = {
  fromString: (value: string): CompanyId => {
    return CompanyIdSchema.parse(value) as CompanyId
  },
  toString: (id: CompanyId): string => id as string,
}

export const InvestorId = {
  fromString: (value: string): InvestorId => {
    return InvestorIdSchema.parse(value) as InvestorId
  },
  toString: (id: InvestorId): string => id as string,
}

export const DealId = {
  fromString: (value: string): DealId => {
    return DealIdSchema.parse(value) as DealId
  },
  toString: (id: DealId): string => id as string,
}

// ============================================================================
// Money Value Object
// ============================================================================

export const MoneySchema = z.object({
  amount: z.number(),
  currency: z.string().length(3).default('EUR'),
})

export type MoneyInput = z.infer<typeof MoneySchema>

export class Money {
  public readonly amount: number
  public readonly currency: string

  constructor(amount: number, currency: string = 'EUR') {
    if (amount < 0) {
      throw new Error('Money amount cannot be negative')
    }
    if (currency.length !== 3) {
      throw new Error('Currency must be 3 characters (ISO 4217)')
    }
    this.amount = amount
    this.currency = currency.toUpperCase()
  }

  /**
   * Formats money for display (e.g., "1.234.567,89 EUR" or "€1,234,567.89")
   */
  format(locale: string = 'de-DE'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: this.currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(this.amount)
  }

  /**
   * Formats as millions (e.g., "50 Mio. EUR")
   */
  formatMillions(locale: string = 'de-DE'): string {
    const millions = this.amount / 1_000_000
    return `${millions.toFixed(1)} Mio. ${this.currency}`
  }

  /**
   * Adds two money amounts (must be same currency)
   */
  add(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error(`Cannot add ${this.currency} and ${other.currency}`)
    }
    return new Money(this.amount + other.amount, this.currency)
  }

  /**
   * Subtracts two money amounts (must be same currency)
   */
  subtract(other: Money): Money {
    if (this.currency !== other.currency) {
      throw new Error(`Cannot subtract ${this.currency} and ${other.currency}`)
    }
    if (this.amount < other.amount) {
      throw new Error('Result would be negative')
    }
    return new Money(this.amount - other.amount, this.currency)
  }

  /**
   * Multiplies by a factor
   */
  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency)
  }

  /**
   * Divides by a number
   */
  divide(divisor: number): Money {
    if (divisor === 0) {
      throw new Error('Cannot divide by zero')
    }
    return new Money(this.amount / divisor, this.currency)
  }

  /**
   * Checks if amount is within range
   */
  isWithinRange(min: Money, max: Money): boolean {
    if (this.currency !== min.currency || this.currency !== max.currency) {
      return false
    }
    return this.amount >= min.amount && this.amount <= max.amount
  }

  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency
  }
}

// ============================================================================
// Address Value Object
// ============================================================================

export const AddressSchema = z.object({
  street: z.string().optional(),
  city: z.string().min(1),
  postalCode: z.string().optional(),
  country: z.string().min(2).max(2), // ISO 3166-1 alpha-2
  region: z.string().optional(),
})

export type AddressInput = z.infer<typeof AddressSchema>

export class Address {
  public readonly street?: string
  public readonly city: string
  public readonly postalCode?: string
  public readonly country: string
  public readonly region?: string

  constructor(input: AddressInput) {
    if (input.country.length !== 2) {
      throw new Error('Country must be ISO 3166-1 alpha-2 code (2 characters)')
    }
    this.street = input.street
    this.city = input.city
    this.postalCode = input.postalCode
    this.country = input.country.toUpperCase()
    this.region = input.region
  }

  /**
   * Formats address as single line
   */
  formatSingleLine(): string {
    const parts: string[] = []
    if (this.street) parts.push(this.street)
    if (this.postalCode && this.city) {
      parts.push(`${this.postalCode} ${this.city}`)
    } else if (this.city) {
      parts.push(this.city)
    }
    if (this.region) parts.push(this.region)
    parts.push(this.country)
    return parts.join(', ')
  }

  /**
   * Formats address as multi-line
   */
  formatMultiLine(): string {
    const lines: string[] = []
    if (this.street) lines.push(this.street)
    if (this.postalCode && this.city) {
      lines.push(`${this.postalCode} ${this.city}`)
    } else if (this.city) {
      lines.push(this.city)
    }
    if (this.region) lines.push(this.region)
    lines.push(this.country)
    return lines.join('\n')
  }

  /**
   * Gets country name from code
   */
  getCountryName(): string {
    const countryNames: Record<string, string> = {
      DE: 'Deutschland',
      AT: 'Österreich',
      CH: 'Schweiz',
      US: 'United States',
      GB: 'United Kingdom',
      FR: 'France',
      // Add more as needed
    }
    return countryNames[this.country] || this.country
  }

  equals(other: Address): boolean {
    return (
      this.street === other.street &&
      this.city === other.city &&
      this.postalCode === other.postalCode &&
      this.country === other.country &&
      this.region === other.region
    )
  }
}

// ============================================================================
// Sector/Industry Value Object
// ============================================================================

export enum Sector {
  // Technology
  SOFTWARE = 'software',
  FINTECH = 'fintech',
  HEALTHCARE_IT = 'healthcare_it',
  AI_ML = 'ai_ml',
  CYBERSECURITY = 'cybersecurity',
  
  // Financial Services
  BANKING = 'banking',
  INSURANCE = 'insurance',
  ASSET_MANAGEMENT = 'asset_management',
  
  // Healthcare
  PHARMA = 'pharma',
  MEDICAL_DEVICES = 'medical_devices',
  HEALTHCARE_SERVICES = 'healthcare_services',
  
  // Industrial
  MANUFACTURING = 'manufacturing',
  AUTOMOTIVE = 'automotive',
  LOGISTICS = 'logistics',
  
  // Consumer
  RETAIL = 'retail',
  E_COMMERCE = 'e_commerce',
  CONSUMER_GOODS = 'consumer_goods',
  
  // Other
  CONSULTING = 'consulting',
  REAL_ESTATE = 'real_estate',
  ENERGY = 'energy',
}

export class SectorHelper {
  static getDisplayName(sector: Sector): string {
    const names: Record<Sector, string> = {
      [Sector.SOFTWARE]: 'Software',
      [Sector.FINTECH]: 'FinTech',
      [Sector.HEALTHCARE_IT]: 'Healthcare IT',
      [Sector.AI_ML]: 'AI/ML',
      [Sector.CYBERSECURITY]: 'Cybersecurity',
      [Sector.BANKING]: 'Banking',
      [Sector.INSURANCE]: 'Insurance',
      [Sector.ASSET_MANAGEMENT]: 'Asset Management',
      [Sector.PHARMA]: 'Pharma',
      [Sector.MEDICAL_DEVICES]: 'Medical Devices',
      [Sector.HEALTHCARE_SERVICES]: 'Healthcare Services',
      [Sector.MANUFACTURING]: 'Manufacturing',
      [Sector.AUTOMOTIVE]: 'Automotive',
      [Sector.LOGISTICS]: 'Logistics',
      [Sector.RETAIL]: 'Retail',
      [Sector.E_COMMERCE]: 'E-Commerce',
      [Sector.CONSUMER_GOODS]: 'Consumer Goods',
      [Sector.CONSULTING]: 'Consulting',
      [Sector.REAL_ESTATE]: 'Real Estate',
      [Sector.ENERGY]: 'Energy',
    }
    return names[sector] || sector
  }

  static sectorsOverlap(sector1: Sector, sector2: Sector): boolean {
    // Define sector groups
    const techSectors = [Sector.SOFTWARE, Sector.FINTECH, Sector.HEALTHCARE_IT, Sector.AI_ML, Sector.CYBERSECURITY]
    const healthcareSectors = [Sector.HEALTHCARE_IT, Sector.PHARMA, Sector.MEDICAL_DEVICES, Sector.HEALTHCARE_SERVICES]
    
    if (sector1 === sector2) return true
    if (techSectors.includes(sector1) && techSectors.includes(sector2)) return true
    if (healthcareSectors.includes(sector1) && healthcareSectors.includes(sector2)) return true
    
    return false
  }
}

// ============================================================================
// Legal Form Enum
// ============================================================================

export enum LegalForm {
  // Germany
  GMBH = 'GmbH',
  AG = 'AG',
  UG = 'UG',
  KG = 'KG',
  OHG = 'OHG',
  
  // Austria
  GMBH_AT = 'GmbH (AT)',
  AG_AT = 'AG (AT)',
  
  // Switzerland
  AG_CH = 'AG (CH)',
  GMBH_CH = 'GmbH (CH)',
  
  // International
  LIMITED = 'Limited',
  INC = 'Inc.',
  LLC = 'LLC',
  SA = 'SA',
  NV = 'NV',
  BV = 'BV',
  
  // Other
  PARTNERSHIP = 'Partnership',
  SOLE_PROPRIETORSHIP = 'Sole Proprietorship',
}

export class LegalFormHelper {
  static isPublicCompany(legalForm: LegalForm): boolean {
    return [
      LegalForm.AG,
      LegalForm.AG_AT,
      LegalForm.AG_CH,
      LegalForm.INC,
      LegalForm.SA,
      LegalForm.NV,
    ].includes(legalForm)
  }

  static getDisplayName(legalForm: LegalForm): string {
    return legalForm
  }
}

// ============================================================================
// Investment Stage Enum
// ============================================================================

export enum InvestmentStage {
  SEED = 'seed',
  SERIES_A = 'series_a',
  SERIES_B = 'series_b',
  SERIES_C = 'series_c',
  GROWTH = 'growth',
  LATE_STAGE = 'late_stage',
  BUYOUT = 'buyout',
  MBO = 'mbo',
  MBI = 'mbi',
}

export class InvestmentStageHelper {
  static getDisplayName(stage: InvestmentStage): string {
    const names: Record<InvestmentStage, string> = {
      [InvestmentStage.SEED]: 'Seed',
      [InvestmentStage.SERIES_A]: 'Series A',
      [InvestmentStage.SERIES_B]: 'Series B',
      [InvestmentStage.SERIES_C]: 'Series C',
      [InvestmentStage.GROWTH]: 'Growth',
      [InvestmentStage.LATE_STAGE]: 'Late Stage',
      [InvestmentStage.BUYOUT]: 'Buyout',
      [InvestmentStage.MBO]: 'Management Buyout',
      [InvestmentStage.MBI]: 'Management Buy-in',
    }
    return names[stage] || stage
  }

  static isEarlyStage(stage: InvestmentStage): boolean {
    return [InvestmentStage.SEED, InvestmentStage.SERIES_A].includes(stage)
  }

  static isLateStage(stage: InvestmentStage): boolean {
    return [
      InvestmentStage.LATE_STAGE,
      InvestmentStage.BUYOUT,
      InvestmentStage.MBO,
      InvestmentStage.MBI,
    ].includes(stage)
  }
}

