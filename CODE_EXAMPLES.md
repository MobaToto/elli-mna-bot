# Elli AI - Code Examples for Refactoring
## Reference Implementations for Key Components

---

## 1. Domain Models

### Company Entity

```typescript
// domain/company.ts
import { z } from 'zod'

export const CompanyIdSchema = z.string().brand<'CompanyId'>()
export type CompanyId = z.infer<typeof CompanyIdSchema>

export enum LegalForm {
  GMBH = 'GmbH',
  AG = 'AG',
  UG = 'UG',
  LIMITED = 'Limited',
  SA = 'SA',
  // ...
}

export interface Address {
  street?: string
  city: string
  postalCode?: string
  country: string
  region?: string
}

export interface CompanyIdentifiers {
  orbisId?: string
  dunsNumber?: string
  registrationNumber?: string
  vatNumber?: string
  taxId?: string
}

export interface BusinessModel {
  products: string[]
  services: string[]
  targetCustomers: string[]
  valueProposition: string
  geographies: string[]
}

export class Company {
  constructor(
    public readonly id: CompanyId,
    public readonly legalName: string,
    public readonly tradingName?: string,
    public readonly legalForm: LegalForm,
    public readonly headquarters: Address,
    public readonly identifiers: CompanyIdentifiers,
    public readonly businessModel: BusinessModel,
    public readonly financials?: FinancialData,
    public readonly ownership?: OwnershipStructure,
    public readonly website?: string,
    public readonly sources: DataSource[] = [],
  ) {}
  
  getDisplayName(): string {
    return this.tradingName || this.legalName
  }
  
  isPublicCompany(): boolean {
    return this.legalForm === LegalForm.AG ||
           this.legalForm === LegalForm.SA
  }
  
  hasCompleteFinancials(): boolean {
    return !!this.financials &&
           !!this.financials.revenue &&
           !!this.financials.ebitda &&
           !!this.financials.netIncome
  }
  
  getRevenueRange(): { min: number; max: number } | null {
    if (!this.financials?.revenue) return null
    
    // Add uncertainty margin
    const margin = 0.1
    return {
      min: this.financials.revenue * (1 - margin),
      max: this.financials.revenue * (1 + margin),
    }
  }
}
```

### Investor Entity

```typescript
// domain/investor.ts
export enum InvestorType {
  PRIVATE_EQUITY = 'private_equity',
  VENTURE_CAPITAL = 'venture_capital',
  GROWTH_EQUITY = 'growth_equity',
  STRATEGIC = 'strategic',
  CORPORATE_VC = 'corporate_vc',
  FAMILY_OFFICE = 'family_office',
}

export interface InvestmentMandate {
  sectors: Sector[]
  geographies: string[]
  ticketSize: { min: number; max: number }
  stages: InvestmentStage[]
  typicalOwnership: { min: number; max: number } // percentage
  investmentHorizon: number // years
}

export class Investor {
  constructor(
    public readonly id: InvestorId,
    public readonly name: string,
    public readonly type: InvestorType,
    public readonly mandate: InvestmentMandate,
    public readonly dealHistory: Deal[],
    public readonly sources: DataSource[] = [],
  ) {}
  
  hasInvestedInSector(sector: Sector): boolean {
    return this.dealHistory.some(deal => 
      deal.targetSector === sector
    )
  }
  
  getAverageDealSize(): number {
    if (this.dealHistory.length === 0) return 0
    
    const total = this.dealHistory.reduce(
      (sum, deal) => sum + (deal.dealSize || 0),
      0
    )
    return total / this.dealHistory.length
  }
  
  getRecentDeals(years: number = 3): Deal[] {
    const cutoff = new Date()
    cutoff.setFullYear(cutoff.getFullYear() - years)
    
    return this.dealHistory.filter(deal => 
      deal.closeDate && deal.closeDate >= cutoff
    )
  }
  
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
}
```

---

## 2. Provider Adapter Pattern

### Provider Interface

```typescript
// core/interfaces/dataProviders.ts
export interface ICompanyDataProvider {
  /**
   * Search for companies by name, country, etc.
   */
  searchCompanies(criteria: CompanySearchCriteria): Promise<Company[]>
  
  /**
   * Get company details by ID
   */
  getCompanyDetails(companyId: string): Promise<Company | null>
  
  /**
   * Get ownership structure
   */
  getOwnershipStructure(companyId: string): Promise<OwnershipStructure | null>
  
  /**
   * Get subsidiaries
   */
  getSubsidiaries(companyId: string): Promise<Company[]>
  
  /**
   * Provider name for source attribution
   */
  readonly providerName: string
}

export interface IFinancialDataProvider {
  getFinancials(companyId: string, periods?: number): Promise<FinancialData | null>
  getKeyRatios(companyId: string): Promise<KeyRatios | null>
  getPeerUniverse(companyId: string): Promise<Company[]>
  readonly providerName: string
}

export interface IDealDataProvider {
  searchDeals(criteria: DealSearchCriteria): Promise<Deal[]>
  getDealHistory(companyId: string): Promise<Deal[]>
  getInvestorProfiles(criteria: InvestorCriteria): Promise<Investor[]>
  getInvestorDeals(investorId: string, filters?: DealFilters): Promise<Deal[]>
  readonly providerName: string
}
```

### Orbis Adapter Implementation

```typescript
// adapters/orbis/orbisAdapter.ts
import { z } from 'zod'
import { ICompanyDataProvider } from '../../core/interfaces/dataProviders.js'
import { Company, CompanyId } from '../../domain/company.js'
import { RateLimitedApiClient } from '../../infrastructure/resilience/rateLimitedClient.js'

const OrbisCompanySchema = z.object({
  bvdId: z.string(),
  name: z.string(),
  legalForm: z.string(),
  country: z.string(),
  city: z.string(),
  address: z.string().optional(),
  registrationNumber: z.string().optional(),
  vatNumber: z.string().optional(),
  revenue: z.number().optional(),
  employees: z.number().optional(),
  website: z.string().url().optional(),
})

export class OrbisAdapter implements ICompanyDataProvider {
  readonly providerName = 'orbis'
  
  constructor(
    private config: OrbisConfig,
    private apiClient: RateLimitedApiClient,
  ) {}
  
  async searchCompanies(criteria: CompanySearchCriteria): Promise<Company[]> {
    const response = await this.apiClient.request({
      method: 'POST',
      url: '/companies/search',
      data: {
        name: criteria.name,
        country: criteria.country,
        legalForm: criteria.legalForm,
        limit: criteria.limit || 50,
      },
    })
    
    // Validate response
    const validated = z.array(OrbisCompanySchema).parse(response.data.companies)
    
    // Normalize to domain model
    return validated.map(orbisData => this.normalizeToCompany(orbisData))
  }
  
  async getCompanyDetails(companyId: string): Promise<Company | null> {
    try {
      const response = await this.apiClient.request({
        method: 'GET',
        url: `/companies/${companyId}`,
      })
      
      const validated = OrbisCompanySchema.parse(response.data)
      return this.normalizeToCompany(validated)
    } catch (error) {
      if (error.statusCode === 404) {
        return null
      }
      throw error
    }
  }
  
  async getOwnershipStructure(companyId: string): Promise<OwnershipStructure | null> {
    const response = await this.apiClient.request({
      method: 'GET',
      url: `/companies/${companyId}/ownership`,
    })
    
    return this.normalizeOwnership(response.data)
  }
  
  private normalizeToCompany(orbisData: z.infer<typeof OrbisCompanySchema>): Company {
    return new Company(
      CompanyId.fromString(orbisData.bvdId),
      orbisData.name,
      undefined, // tradingName
      this.mapLegalForm(orbisData.legalForm),
      {
        country: orbisData.country,
        city: orbisData.city,
        address: orbisData.address,
      },
      {
        orbisId: orbisData.bvdId,
        registrationNumber: orbisData.registrationNumber,
        vatNumber: orbisData.vatNumber,
      },
      {
        products: [],
        services: [],
        targetCustomers: [],
        valueProposition: '',
        geographies: [orbisData.country],
      },
      undefined, // financials (from different provider)
      undefined, // ownership
      orbisData.website,
      [{
        provider: 'orbis',
        entity: orbisData.bvdId,
        timestamp: new Date(),
        confidence: 0.95,
        dataQuality: 'high',
        fields: ['legalName', 'legalForm', 'headquarters', 'identifiers'],
      }],
    )
  }
  
  private mapLegalForm(orbisForm: string): LegalForm {
    const mapping: Record<string, LegalForm> = {
      'GmbH': LegalForm.GMBH,
      'AG': LegalForm.AG,
      'UG': LegalForm.UG,
      // ...
    }
    return mapping[orbisForm] || LegalForm.GMBH
  }
}
```

---

## 3. Investor Scoring Engine

```typescript
// services/investorScoringEngine.ts
export interface ScoringWeights {
  mandate: number      // Default: 0.40
  sector: number       // Default: 0.25
  size: number         // Default: 0.15
  geography: number    // Default: 0.10
  stage: number        // Default: 0.05
  ownership: number    // Default: 0.05
}

export class InvestorScoringEngine {
  private defaultWeights: ScoringWeights = {
    mandate: 0.40,
    sector: 0.25,
    size: 0.15,
    geography: 0.10,
    stage: 0.05,
    ownership: 0.05,
  }
  
  constructor(
    private weights: ScoringWeights = this.defaultWeights,
  ) {
    this.validateWeights()
  }
  
  async scoreInvestor(
    target: Company,
    investor: Investor,
    allDeals: Deal[]
  ): Promise<InvestorMatchScore> {
    // Get relevant deals for this investor
    const relevantDeals = this.findRelevantDeals(target, investor, allDeals)
    
    // Calculate category scores
    const categoryScores = {
      mandate: this.scoreMandate(target, investor, relevantDeals),
      sector: this.scoreSector(target, investor),
      size: this.scoreSize(target, investor),
      geography: this.scoreGeography(target, investor),
      stage: this.scoreStage(target, investor),
      ownership: this.scoreOwnership(target, investor),
    }
    
    // Calculate overall score
    const overallScore = (
      categoryScores.mandate * this.weights.mandate +
      categoryScores.sector * this.weights.sector +
      categoryScores.size * this.weights.size +
      categoryScores.geography * this.weights.geography +
      categoryScores.stage * this.weights.stage +
      categoryScores.ownership * this.weights.ownership
    )
    
    // Build rationale
    const rationale = this.buildRationale(
      target,
      investor,
      relevantDeals,
      categoryScores
    )
    
    return {
      investor,
      overallScore: Math.round(overallScore),
      categoryScores,
      rationale,
      confidence: this.calculateConfidence(relevantDeals, investor),
      sources: this.getSources(investor),
    }
  }
  
  private scoreMandate(
    target: Company,
    investor: Investor,
    relevantDeals: Deal[]
  ): number {
    if (relevantDeals.length === 0) return 0
    
    let score = 0
    
    // Number of similar deals (max 50 points)
    const dealCountScore = Math.min(relevantDeals.length * 10, 50)
    score += dealCountScore
    
    // Recency of deals (max 30 points)
    const recentDeals = relevantDeals.filter(deal => {
      if (!deal.closeDate) return false
      const yearsAgo = (Date.now() - deal.closeDate.getTime()) / (1000 * 60 * 60 * 24 * 365)
      return yearsAgo <= 3
    })
    const recencyScore = Math.min(recentDeals.length * 15, 30)
    score += recencyScore
    
    // Deal size similarity (max 20 points)
    if (target.financials?.revenue) {
      const targetSize = target.financials.revenue
      const similarSizeDeals = relevantDeals.filter(deal => {
        if (!deal.dealSize) return false
        const ratio = deal.dealSize / targetSize
        return ratio >= 0.5 && ratio <= 2.0
      })
      const sizeScore = Math.min(similarSizeDeals.length * 10, 20)
      score += sizeScore
    }
    
    return Math.min(score, 100)
  }
  
  private scoreSector(target: Company, investor: Investor): number {
    if (!target.businessModel) return 0
    
    // Check if investor's mandate includes target sector
    const sectorMatch = investor.mandate.sectors.some(sector =>
      target.businessModel.geographies.includes(sector) ||
      this.sectorsOverlap(sector, target.businessModel)
    )
    
    if (!sectorMatch) return 0
    
    // Check deal history in sector
    const sectorDeals = investor.dealHistory.filter(deal =>
      deal.targetSector === target.businessModel?.primarySector
    )
    
    if (sectorDeals.length === 0) return 50 // Mandate match but no history
    if (sectorDeals.length >= 5) return 100 // Strong history
    return 50 + (sectorDeals.length * 10) // Linear scale
  }
  
  private scoreSize(target: Company, investor: Investor): number {
    if (!target.financials?.revenue) return 50 // Unknown, neutral score
    
    const targetSize = target.financials.revenue
    const investorRange = investor.mandate.ticketSize
    
    // Perfect fit
    if (targetSize >= investorRange.min && targetSize <= investorRange.max) {
      return 100
    }
    
    // Close fit (within 20%)
    const margin = 0.2
    if (targetSize >= investorRange.min * (1 - margin) &&
        targetSize <= investorRange.max * (1 + margin)) {
      return 80
    }
    
    // Outside range
    return 0
  }
  
  private buildRationale(
    target: Company,
    investor: Investor,
    relevantDeals: Deal[],
    scores: CategoryScores
  ): Rationale {
    const strengths: string[] = []
    const concerns: string[] = []
    const dealExamples: Deal[] = []
    
    // Mandate rationale
    if (scores.mandate >= 80) {
      strengths.push(
        `Starke Übereinstimmung: ${relevantDeals.length} ähnliche Deals in den letzten 3 Jahren`
      )
      dealExamples.push(...relevantDeals.slice(0, 3))
    } else if (scores.mandate < 50) {
      concerns.push(
        `Keine ähnlichen Deals in der Historie. Mandat möglicherweise nicht passend.`
      )
    }
    
    // Sector rationale
    if (scores.sector >= 70) {
      const sectorDeals = investor.dealHistory.filter(deal =>
        deal.targetSector === target.businessModel?.primarySector
      )
      strengths.push(
        `Aktiver Investor in ${target.businessModel?.primarySector} mit ${sectorDeals.length} Deals`
      )
    } else if (scores.sector < 30) {
      concerns.push(
        `Keine oder geringe Erfahrung in ${target.businessModel?.primarySector}`
      )
    }
    
    // Size rationale
    if (scores.size >= 70) {
      const avgDealSize = investor.getAverageDealSize()
      strengths.push(
        `Typische Deal-Größe (${this.formatMoney(avgDealSize)}) passt zu Zielunternehmen (${this.formatMoney(target.financials?.revenue || 0)})`
      )
    } else if (scores.size < 50) {
      concerns.push(
        `Deal-Größe außerhalb des typischen Bereichs (${this.formatMoney(investor.mandate.ticketSize.min)} - ${this.formatMoney(investor.mandate.ticketSize.max)})`
      )
    }
    
    return { strengths, concerns, dealExamples }
  }
  
  private validateWeights(): void {
    const sum = Object.values(this.weights).reduce((a, b) => a + b, 0)
    if (Math.abs(sum - 1.0) > 0.01) {
      throw new Error(`Scoring weights must sum to 1.0, got ${sum}`)
    }
  }
}
```

---

## 4. Rate Limiting & Resilience

```typescript
// infrastructure/resilience/rateLimitedClient.ts
import Bottleneck from 'bottleneck'
import { CircuitBreaker } from './circuitBreaker.js'

export class RateLimitedApiClient {
  private rateLimiter: Bottleneck
  private circuitBreaker: CircuitBreaker
  
  constructor(
    private config: {
      requestsPerSecond: number
      requestsPerDay: number
      retryConfig: RetryConfig
      circuitBreakerConfig: CircuitBreakerConfig
    }
  ) {
    this.rateLimiter = new Bottleneck({
      reservoir: config.requestsPerDay,
      reservoirRefreshAmount: config.requestsPerDay,
      reservoirRefreshInterval: 24 * 60 * 60 * 1000, // 24 hours
      maxConcurrent: config.requestsPerSecond,
      minTime: 1000 / config.requestsPerSecond,
    })
    
    this.circuitBreaker = new CircuitBreaker(config.circuitBreakerConfig)
  }
  
  async request<T>(config: RequestConfig): Promise<T> {
    // Check circuit breaker
    if (this.circuitBreaker.isOpen()) {
      throw new CircuitBreakerOpenError(
        `Circuit breaker is open for ${config.url}`
      )
    }
    
    try {
      // Rate limit
      const result = await this.rateLimiter.schedule(() =>
        this.executeWithRetry<T>(config)
      )
      
      // Record success
      this.circuitBreaker.recordSuccess()
      
      return result
    } catch (error) {
      // Record failure
      this.circuitBreaker.recordFailure()
      throw error
    }
  }
  
  private async executeWithRetry<T>(config: RequestConfig): Promise<T> {
    return retry(
      async () => {
        const response = await axios.request<T>(config)
        return response.data
      },
      {
        retries: this.config.retryConfig.maxRetries,
        factor: this.config.retryConfig.backoffFactor,
        minTimeout: this.config.retryConfig.minTimeout,
        maxTimeout: this.config.retryConfig.maxTimeout,
        onRetry: (error, attempt) => {
          logger.warn('api', `Retry attempt ${attempt}`, {
            url: config.url,
            error: error.message,
          })
        },
      }
    )
  }
}

// infrastructure/resilience/circuitBreaker.ts
export class CircuitBreaker {
  private state: 'closed' | 'open' | 'half-open' = 'closed'
  private failures = 0
  private lastFailureTime?: Date
  private nextAttemptTime?: Date
  
  constructor(
    private config: {
      failureThreshold: number // Open after N failures
      resetTimeout: number // Try again after ms
      successThreshold: number // Close after N successes in half-open
    }
  ) {}
  
  isOpen(): boolean {
    if (this.state === 'open') {
      // Check if we should try again
      if (this.nextAttemptTime && new Date() >= this.nextAttemptTime) {
        this.state = 'half-open'
        this.failures = 0
        return false
      }
      return true
    }
    return false
  }
  
  recordSuccess(): void {
    if (this.state === 'half-open') {
      this.failures++
      if (this.failures >= this.config.successThreshold) {
        this.state = 'closed'
        this.failures = 0
      }
    } else if (this.state === 'closed') {
      this.failures = 0
    }
  }
  
  recordFailure(): void {
    this.failures++
    this.lastFailureTime = new Date()
    
    if (this.state === 'half-open') {
      // Failed in half-open, go back to open
      this.state = 'open'
      this.nextAttemptTime = new Date(
        Date.now() + this.config.resetTimeout
      )
    } else if (this.failures >= this.config.failureThreshold) {
      // Too many failures, open circuit
      this.state = 'open'
      this.nextAttemptTime = new Date(
        Date.now() + this.config.resetTimeout
      )
    }
  }
}
```

---

## 5. Structured LLM Prompting

```typescript
// services/structuredAIService.ts
import { z } from 'zod'

const AnalysisResponseSchema = z.object({
  executiveSummary: z.string(),
  companyProfile: z.object({
    keyFacts: z.array(z.string()),
    financials: z.object({
      revenue: z.number().optional(),
      ebitda: z.number().optional(),
      margin: z.number().optional(),
    }).optional(),
    ownership: z.object({
      type: z.string(),
      beneficialOwners: z.array(z.string()),
    }).optional(),
  }),
  investors: z.array(z.object({
    name: z.string(),
    score: z.number(),
    rationale: z.string(),
    dealExamples: z.array(z.string()),
  })),
  sources: z.array(z.string()),
  assumptions: z.array(z.string()),
})

export class StructuredAIService {
  async generateAnalysis(
    query: string,
    context: StructuredContext
  ): Promise<AnalysisResponse> {
    const systemPrompt = this.buildSystemPrompt()
    const userPrompt = this.buildUserPrompt(query, context)
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    })
    
    // Parse and validate
    const rawResponse = JSON.parse(completion.choices[0].message.content || '{}')
    const analysis = AnalysisResponseSchema.parse(rawResponse)
    
    // Add source attribution
    return {
      ...analysis,
      sources: context.sources.map(s => `${s.provider}: ${s.entity}`),
      assumptions: [
        ...analysis.assumptions,
        ...context.assumptions,
      ],
      dataQuality: this.assessDataQuality(context),
    }
  }
  
  private buildSystemPrompt(): string {
    return `Du bist Elli, ein M&A-Analyst. Du erhältst strukturierte Daten und musst diese analysieren.

**WICHTIG:**
- Verwende NUR die bereitgestellten Daten
- Wenn Daten fehlen, kennzeichne dies explizit in "assumptions"
- Zitiere Quellen für alle Aussagen
- Unterscheide zwischen Fakten und Annahmen
- Verwende M&A-Fachterminologie

**Antwortformat (JSON):**
{
  "executiveSummary": "2-3 Sätze Zusammenfassung",
  "companyProfile": {
    "keyFacts": ["Fakt 1", "Fakt 2", ...],
    "financials": {
      "revenue": 12345678,
      "ebitda": 1234567,
      "margin": 0.15
    },
    "ownership": {
      "type": "Private",
      "beneficialOwners": ["Owner 1", "Owner 2"]
    }
  },
  "investors": [
    {
      "name": "Investor Name",
      "score": 85,
      "rationale": "Warum passt dieser Investor",
      "dealExamples": ["Deal 1", "Deal 2"]
    }
  ],
  "sources": ["Quelle 1", "Quelle 2"],
  "assumptions": ["Annahme 1", "Annahme 2"]
}`
  }
  
  private buildUserPrompt(
    query: string,
    context: StructuredContext
  ): string {
    return `
Frage: ${query}

## Verfügbare Daten

### Unternehmen
${JSON.stringify(context.companyProfile, null, 2)}

### Finanzdaten
${JSON.stringify(context.financials, null, 2)}

### Potenzielle Investoren (Top 10)
${JSON.stringify(context.investors?.slice(0, 10), null, 2)}

### Relevante Deals
${JSON.stringify(context.deals, null, 2)}

Analysiere diese Daten und beantworte die Frage im angegebenen JSON-Format.`
  }
  
  private assessDataQuality(context: StructuredContext): DataQuality {
    let completeness = 0
    let confidence = 0
    
    if (context.companyProfile) completeness += 30
    if (context.financials) completeness += 30
    if (context.investors && context.investors.length > 0) completeness += 25
    if (context.deals && context.deals.length > 0) completeness += 15
    
    // Calculate confidence from source quality
    if (context.sources.length > 0) {
      const avgConfidence = context.sources.reduce(
        (sum, s) => sum + s.confidence,
        0
      ) / context.sources.length
      confidence = avgConfidence * 100
    }
    
    return {
      completeness,
      confidence,
      gaps: this.identifyGaps(context),
    }
  }
}
```

---

## 6. Website Parser

```typescript
// services/websiteParser.ts
import * as cheerio from 'cheerio'
import axios from 'axios'

export class WebsiteParser {
  async parseCompanyWebsite(url: string): Promise<WebsiteParseResult> {
    const html = await this.fetchWebsite(url)
    const $ = cheerio.load(html)
    
    // Extract in parallel
    const [imprint, businessModel, team, locations] = await Promise.all([
      this.extractImprint(url),
      this.extractBusinessModel($, url),
      this.extractTeam($, url),
      this.extractLocations($),
    ])
    
    return {
      companyName: this.extractCompanyName($),
      legalName: imprint?.companyName,
      website: url,
      businessModel,
      legal: {
        imprint,
        registrationNumber: imprint?.registrationNumber,
        vatNumber: imprint?.vatNumber,
        legalForm: this.detectLegalForm(imprint),
        headquarters: imprint?.address,
      },
      team: {
        executives: team.executives,
        board: team.board,
        keyPersonnel: team.keyPersonnel,
      },
      locations,
      extractedIdentifiers: await this.extractIdentifiers(imprint, html),
      confidence: this.calculateConfidence(imprint, businessModel),
      sources: {
        imprint: imprint ? `${url}/imprint` : undefined,
        about: `${url}/about`,
        team: `${url}/team`,
      },
    }
  }
  
  private async extractImprint(baseUrl: string): Promise<ImprintData | null> {
    const paths = ['/imprint', '/impressum', '/legal', '/legal-notice']
    
    for (const path of paths) {
      try {
        const url = new URL(path, baseUrl).toString()
        const html = await this.fetchPage(url)
        const $ = cheerio.load(html)
        
        return {
          companyName: this.extractText($, ['h1', '.company-name', 'strong']),
          address: this.extractAddress($),
          registrationNumber: this.extractRegistrationNumber($),
          vatNumber: this.extractVATNumber($),
          managingDirector: this.extractManagingDirector($),
        }
      } catch (error) {
        continue
      }
    }
    
    return null
  }
  
  private extractAddress($: cheerio.CheerioAPI): Address | null {
    // Try multiple selectors
    const addressText = this.extractText($, [
      '.address',
      '[itemprop="address"]',
      'address',
    ])
    
    if (!addressText) return null
    
    // Parse address components
    const countryMatch = addressText.match(/(Germany|Deutschland|D|GER)/i)
    const cityMatch = addressText.match(/(\d{5})\s+([A-ZÄÖÜ][a-zäöü]+)/)
    
    return {
      street: this.extractStreet(addressText),
      city: cityMatch ? cityMatch[2] : '',
      postalCode: cityMatch ? cityMatch[1] : undefined,
      country: countryMatch ? 'Germany' : 'Unknown',
    }
  }
  
  private extractRegistrationNumber($: cheerio.CheerioAPI): string | null {
    // Look for HRB, HRA, etc.
    const text = $('body').text()
    const match = text.match(/(?:HRB|HRA|Handelsregisternummer)[:\s]+([A-Z]+\s+\d+)/i)
    return match ? match[1] : null
  }
}
```

---

These code examples provide concrete implementations for the key architectural components needed to transform Elli into a production-ready M&A assistant.

