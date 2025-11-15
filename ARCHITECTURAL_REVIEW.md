# Elli AI - Architectural Review
## Senior Backend Engineer & Architect Assessment

**Review Date:** 2024  
**Reviewer:** Senior Backend Engineer, Big4 Transaction Advisory  
**Codebase Version:** Current (Post-Modular Refactoring)

---

## Executive Summary

Elli AI shows a **solid foundation** with modular architecture and clear separation of concerns. However, significant **architectural gaps** exist that prevent it from meeting professional M&A requirements. The system currently operates as a **prototype** rather than a production-ready M&A assistant.

**Overall Assessment:** ⚠️ **Requires Major Refactoring** before production use

**Key Strengths:**
- ✅ Clean modular architecture (6 core modules)
- ✅ Type-safe interfaces and error handling
- ✅ Structured logging
- ✅ Secrets management infrastructure

**Critical Gaps:**
- ❌ No integration with professional data providers (Orbis, S&P Capital IQ, PitchBook)
- ❌ No structured financial data models
- ❌ No deal history analysis
- ❌ Primitive investor matching (no scoring algorithm)
- ❌ Limited website parsing (no structured extraction)
- ❌ LLM prompts not optimized for structured data
- ❌ No source attribution mechanism
- ❌ Missing rate limiting, retries, circuit breakers

---

## 1. Architecture Analysis

### 1.1 Current Structure

```
✅ Strengths:
- Clear module boundaries (conversation, ai, investor-research, company-research, crm-enrichment, prompt-learning)
- Interface-based design (IInvestorResearchService, ICompanyResearchService, etc.)
- Centralized types and error handling
- Dependency injection pattern

⚠️ Weaknesses:
- Business logic mixed with data access (investor matching in service layer)
- No clear domain model layer
- Missing abstraction for data providers
- Tight coupling to Dynamics 365 and Google Search
```

### 1.2 Separation of Concerns

**Current State:**
- ✅ **Crawling/Parsing:** Isolated in `WebCrawlerService` (but incomplete)
- ⚠️ **Data Enrichment:** Mixed with research services
- ❌ **Business Logic (Scoring/Matching):** Embedded in services, not testable
- ⚠️ **LLM Orchestration:** Basic, not structured for data-driven responses

**Required Improvements:**
1. **Extract Domain Layer:** Create `domain/` with business entities and logic
2. **Provider Abstraction:** Implement adapter pattern for data providers
3. **Scoring Engine:** Separate matching/scoring into dedicated service
4. **Data Pipeline:** Clear stages: Parse → Enrich → Score → Format

---

## 2. Data Provider Integration

### 2.1 Current State

**Implemented:**
- ✅ Microsoft Dynamics 365 (partial, OAuth 2.0)
- ✅ Google Custom Search (basic, with fallback)
- ❌ No professional data providers

**Missing Providers:**
- ❌ Orbis / Moody's (company data, ownership)
- ❌ S&P Capital IQ / Compustat (financials)
- ❌ PitchBook / Refinitiv (deals, investors)
- ❌ Contact enrichment APIs (Hunter, Clearbit)

### 2.2 Provider Abstraction

**Current Problem:**
```typescript
// Tight coupling - investorResearchService directly uses Dynamics365Service
export class InvestorResearchService {
  constructor(private dynamics365Service: IDynamics365Service) {}
  // ...
}
```

**Required Solution:**
```typescript
// Provider-agnostic interface
interface ICompanyDataProvider {
  searchCompanies(criteria: CompanySearchCriteria): Promise<CompanyProfile[]>
  getCompanyFinancials(companyId: string): Promise<FinancialData | null>
  getOwnershipStructure(companyId: string): Promise<OwnershipData | null>
}

interface IDealDataProvider {
  searchDeals(criteria: DealSearchCriteria): Promise<Deal[]>
  getInvestorProfiles(criteria: InvestorCriteria): Promise<InvestorProfile[]>
  getDealHistory(companyId: string): Promise<Deal[]>
}

// Adapter implementations
class OrbisAdapter implements ICompanyDataProvider { ... }
class CapitalIQAdapter implements ICompanyDataProvider { ... }
class PitchBookAdapter implements IDealDataProvider { ... }
```

### 2.3 Authentication & Configuration

**Current State:**
- ✅ Secrets Manager exists
- ✅ Environment-based configuration
- ⚠️ No provider-specific config management

**Issues:**
- No per-provider authentication handling
- No credential rotation support
- Missing API key validation on startup

**Required:**
```typescript
interface ProviderConfig {
  provider: 'orbis' | 'capitaliq' | 'pitchbook' | 'dynamics365'
  credentials: {
    apiKey?: string
    clientId?: string
    clientSecret?: string
    // provider-specific
  }
  rateLimits: {
    requestsPerSecond: number
    requestsPerDay: number
  }
  retryPolicy: RetryConfig
}
```

### 2.4 API Response Validation & Normalization

**Current Problem:**
- No schema validation for API responses
- Direct mapping from API format to internal types
- No data quality checks

**Required:**
```typescript
// Use Zod or similar for runtime validation
import { z } from 'zod'

const OrbisCompanySchema = z.object({
  companyId: z.string(),
  name: z.string(),
  legalForm: z.string(),
  headquarters: z.object({
    country: z.string(),
    city: z.string(),
  }),
  revenue: z.number().optional(),
  employees: z.number().optional(),
})

// Normalize to internal domain model
function normalizeOrbisToCompanyProfile(orbisData: z.infer<typeof OrbisCompanySchema>): CompanyProfile {
  return {
    id: orbisData.companyId,
    legalName: orbisData.name,
    // ... normalized mapping
  }
}
```

### 2.5 Rate Limiting & Retry Strategy

**Current State:**
- ❌ No rate limiting implementation
- ❌ No retry logic
- ❌ No circuit breaker pattern
- ❌ No backoff strategy

**Required Implementation:**
```typescript
class RateLimitedApiClient {
  private rateLimiter: RateLimiter
  private circuitBreaker: CircuitBreaker
  
  async request<T>(config: RequestConfig): Promise<T> {
    // Check rate limit
    await this.rateLimiter.acquire()
    
    // Check circuit breaker
    if (this.circuitBreaker.isOpen()) {
      throw new CircuitBreakerOpenError()
    }
    
    // Retry with exponential backoff
    return retry(
      () => this.executeRequest<T>(config),
      {
        retries: 3,
        factor: 2,
        minTimeout: 1000,
        maxTimeout: 10000,
        onRetry: (error, attempt) => {
          logger.warn('api', `Retry attempt ${attempt}`, { error })
        }
      }
    )
  }
}
```

---

## 3. Investor Matching & Scoring Logic

### 3.1 Current Implementation

**Location:** `server/src/modules/investor-research/investorResearchService.ts`

**Current Logic:**
```typescript
private calculateConfidence(investor: any, criteria: InvestorSearchCriteria): number {
  let confidence = 0.5 // Base confidence
  
  // Simple matching - industry overlap
  if (criteria.industries && investor.industries) {
    const matchingIndustries = criteria.industries.filter(ind =>
      investor.industries.includes(ind)
    )
    confidence += matchingIndustries.length * 0.2
  }
  
  // Region matching
  if (criteria.regions && investor.regions) {
    const matchingRegions = criteria.regions.filter(reg =>
      investor.regions.includes(reg)
    )
    confidence += matchingRegions.length * 0.15
  }
  
  return Math.min(confidence, 1.0)
}
```

**Problems:**
- ❌ No deal history analysis
- ❌ No mandate-based matching
- ❌ No ticket size validation
- ❌ No sector focus scoring
- ❌ No ownership preference consideration
- ❌ Not explainable (no rationale tracking)
- ❌ Hard-coded weights (not configurable)

### 3.2 Required Scoring Engine

**Proposed Architecture:**
```typescript
interface InvestorMatchScore {
  investor: InvestorProfile
  overallScore: number // 0-100
  categoryScores: {
    mandate: number      // Based on deal history
    sector: number       // Sector focus alignment
    size: number        // Ticket size fit
    geography: number   // Geographic preference
    stage: number       // Investment stage
    ownership: number   // Typical ownership stake
  }
  rationale: {
    strengths: string[]
    concerns: string[]
    dealExamples: Deal[]
  }
  confidence: number
  sources: string[]
}

class InvestorScoringEngine {
  async scoreInvestors(
    target: CompanyProfile,
    investors: InvestorProfile[],
    dealHistory: Deal[]
  ): Promise<InvestorMatchScore[]> {
    return Promise.all(
      investors.map(investor => this.scoreInvestor(target, investor, dealHistory))
    )
  }
  
  private async scoreInvestor(
    target: CompanyProfile,
    investor: InvestorProfile,
    dealHistory: Deal[]
  ): Promise<InvestorMatchScore> {
    // 1. Mandate matching (40% weight)
    const mandateScore = this.scoreMandate(target, investor, dealHistory)
    
    // 2. Sector alignment (25% weight)
    const sectorScore = this.scoreSector(target, investor)
    
    // 3. Size fit (15% weight)
    const sizeScore = this.scoreSize(target, investor)
    
    // 4. Geography (10% weight)
    const geoScore = this.scoreGeography(target, investor)
    
    // 5. Stage preference (5% weight)
    const stageScore = this.scoreStage(target, investor)
    
    // 6. Ownership preference (5% weight)
    const ownershipScore = this.scoreOwnership(target, investor)
    
    const overallScore = (
      mandateScore * 0.40 +
      sectorScore * 0.25 +
      sizeScore * 0.15 +
      geoScore * 0.10 +
      stageScore * 0.05 +
      ownershipScore * 0.05
    )
    
    return {
      investor,
      overallScore,
      categoryScores: {
        mandate: mandateScore,
        sector: sectorScore,
        size: sizeScore,
        geography: geoScore,
        stage: stageScore,
        ownership: ownershipScore,
      },
      rationale: this.buildRationale(target, investor, dealHistory),
      confidence: this.calculateConfidence(investor, dealHistory),
      sources: this.getSources(investor),
    }
  }
  
  private scoreMandate(
    target: CompanyProfile,
    investor: InvestorProfile,
    deals: Deal[]
  ): number {
    // Analyze investor's historical deals
    const relevantDeals = deals.filter(deal =>
      deal.investorId === investor.id &&
      this.isSimilarDeal(deal, target)
    )
    
    if (relevantDeals.length === 0) return 0
    
    // Score based on:
    // - Number of similar deals
    // - Recency of deals
    // - Deal success (if available)
    // - Deal size similarity
    
    return this.calculateMandateScore(relevantDeals, target)
  }
  
  private isSimilarDeal(deal: Deal, target: CompanyProfile): boolean {
    // Compare:
    // - Sector/industry
    // - Company size (revenue, employees)
    // - Geography
    // - Business model
    return (
      this.sectorMatch(deal.targetSector, target.sector) &&
      this.sizeMatch(deal.dealSize, target.revenue) &&
      this.geoMatch(deal.targetCountry, target.headquarters.country)
    )
  }
}
```

### 3.3 Edge Cases

**Current Handling:** ❌ None

**Required:**
- Multiple legal entities (group structure)
- Conflicting data from different sources
- Missing financial data
- Ambiguous company matching
- Historical data vs. current state

---

## 4. LLM Usage & Prompting

### 4.1 Current Implementation

**Location:** `server/src/modules/ai/aiService.ts`

**Current Prompt:**
```typescript
buildSystemPrompt(context?: Record<string, any>, suggestions?: PromptSuggestion[]): string {
  let prompt = `Du bist Elli, ein hochspezialisierter M&A-Analyst...
  
  **Deine Hauptaufgaben:**
  1. Strategische Investoren für Zielunternehmen identifizieren
  2. Zielunternehmen recherchieren und analysieren
  ...
  
  Antworte immer auf Deutsch, professionell und mit M&A-Expertise.`
  
  if (context) {
    prompt += `\n\nKontext: ${JSON.stringify(context)}`
  }
  // ...
}
```

**Problems:**
- ❌ No structured data injection
- ❌ LLM can hallucinate (no grounding)
- ❌ No source attribution
- ❌ No template system for structured outputs
- ❌ Context passed as JSON string (inefficient)

### 4.2 Required LLM Architecture

**Proposed Solution:**
```typescript
interface StructuredContext {
  companyProfile?: CompanyProfile
  financials?: FinancialData
  investors?: InvestorMatchScore[]
  deals?: Deal[]
  sources: DataSource[]
  assumptions: string[]
}

class StructuredAIService {
  async generateAnalysis(
    query: string,
    context: StructuredContext
  ): Promise<AnalysisResponse> {
    // 1. Build structured prompt with data
    const systemPrompt = this.buildStructuredPrompt()
    const userPrompt = this.buildUserPrompt(query, context)
    
    // 2. Use function calling / structured outputs
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' }, // Structured output
      functions: this.getAnalysisFunctions(), // Function calling for data access
    })
    
    // 3. Parse and validate response
    const analysis = this.parseAnalysisResponse(completion)
    
    // 4. Add source attribution
    return {
      ...analysis,
      sources: context.sources,
      assumptions: context.assumptions,
      dataQuality: this.assessDataQuality(context),
    }
  }
  
  private buildStructuredPrompt(): string {
    return `Du bist Elli, ein M&A-Analyst. Du erhältst strukturierte Daten und musst diese analysieren.

**WICHTIG:**
- Verwende NUR die bereitgestellten Daten
- Wenn Daten fehlen, kennzeichne dies explizit
- Zitiere Quellen für alle Aussagen
- Unterscheide zwischen Fakten und Annahmen

**Antwortformat (JSON):**
{
  "executiveSummary": "...",
  "companyProfile": {
    "keyFacts": [...],
    "financials": {...},
    "ownership": {...}
  },
  "investors": [
    {
      "name": "...",
      "score": 85,
      "rationale": "...",
      "dealExamples": [...]
    }
  ],
  "sources": [...],
  "assumptions": [...]
}`
  }
  
  private buildUserPrompt(query: string, context: StructuredContext): string {
    // Use prompt template with structured data
    return `
Frage: ${query}

Verfügbare Daten:

## Unternehmen
${JSON.stringify(context.companyProfile, null, 2)}

## Finanzdaten
${JSON.stringify(context.financials, null, 2)}

## Potenzielle Investoren (Top 10)
${JSON.stringify(context.investors?.slice(0, 10), null, 2)}

## Relevante Deals
${JSON.stringify(context.deals, null, 2)}

Analysiere diese Daten und beantworte die Frage.`
  }
}
```

### 4.3 Source Attribution

**Required:**
```typescript
interface DataSource {
  provider: 'orbis' | 'capitaliq' | 'pitchbook' | 'website' | 'dynamics365'
  entity: string // Company ID, Deal ID, etc.
  timestamp: Date
  confidence: number
  dataQuality: 'high' | 'medium' | 'low'
  fields: string[] // Which fields came from this source
}

interface AnalysisResponse {
  content: string
  structuredData: {
    companyProfile: CompanyProfile
    investors: InvestorMatchScore[]
    // ...
  }
  sources: DataSource[]
  assumptions: string[]
  dataQuality: {
    completeness: number // 0-100
    confidence: number // 0-100
    gaps: string[]
  }
}
```

---

## 5. Website Parsing & Company Profile Building

### 5.1 Current State

**Location:** `server/src/services/webCrawlerService.ts`

**Current Implementation:**
- ❌ No actual website scraping (TODO comments)
- ❌ No structured extraction (imprint, team, products)
- ❌ Relies on Google Search snippets
- ❌ No legal entity identification

### 5.2 Required Website Parser

**Proposed Architecture:**
```typescript
interface WebsiteParseResult {
  companyName: string
  legalName?: string
  website: string
  businessModel: {
    products: string[]
    services: string[]
    targetCustomers: string[]
    valueProposition: string
  }
  legal: {
    imprint?: ImprintData
    registrationNumber?: string
    vatNumber?: string
    legalForm?: string
    headquarters?: Address
  }
  team: {
    executives: Contact[]
    board?: Contact[]
    keyPersonnel: Contact[]
  }
  locations: Location[]
  press: {
    news: NewsItem[]
    pressReleases: PressRelease[]
  }
  extractedIdentifiers: {
    orbisId?: string
    dunsNumber?: string
    // Other identifiers
  }
  confidence: number
  sources: {
    imprint: string
    about: string
    team: string
    // ...
  }
}

class WebsiteParser {
  async parseCompanyWebsite(url: string): Promise<WebsiteParseResult> {
    // 1. Fetch and parse HTML
    const html = await this.fetchWebsite(url)
    const $ = cheerio.load(html)
    
    // 2. Extract structured sections
    const imprint = await this.extractImprint($, url)
    const businessModel = await this.extractBusinessModel($)
    const team = await this.extractTeam($)
    const locations = await this.extractLocations($)
    
    // 3. Identify legal entity
    const legalEntity = await this.identifyLegalEntity(imprint)
    
    // 4. Extract identifiers
    const identifiers = await this.extractIdentifiers(imprint, html)
    
    return {
      companyName: this.extractCompanyName($),
      legalName: legalEntity?.name,
      website: url,
      businessModel,
      legal: {
        imprint,
        registrationNumber: identifiers.registrationNumber,
        vatNumber: identifiers.vatNumber,
        legalForm: legalEntity?.legalForm,
        headquarters: imprint?.address,
      },
      team,
      locations,
      extractedIdentifiers: identifiers,
      confidence: this.calculateConfidence(imprint, businessModel),
      sources: {
        imprint: `${url}/imprint`,
        about: `${url}/about`,
        // ...
      },
    }
  }
  
  private async extractImprint($: CheerioStatic, baseUrl: string): Promise<ImprintData> {
    // Try multiple common paths
    const imprintPaths = [
      '/imprint',
      '/impressum',
      '/legal',
      '/legal-notice',
    ]
    
    for (const path of imprintPaths) {
      try {
        const imprintHtml = await this.fetchPage(`${baseUrl}${path}`)
        const $imprint = cheerio.load(imprintHtml)
        
        return {
          companyName: this.extractText($imprint, ['h1', '.company-name', 'strong']),
          address: this.extractAddress($imprint),
          registrationNumber: this.extractRegistrationNumber($imprint),
          vatNumber: this.extractVATNumber($imprint),
          managingDirector: this.extractManagingDirector($imprint),
        }
      } catch (error) {
        continue
      }
    }
    
    throw new Error('Imprint not found')
  }
}
```

---

## 6. Code Quality & Extensibility

### 6.1 Type Safety

**Current State:**
- ✅ TypeScript used
- ⚠️ Many `any` types
- ❌ No runtime validation (Zod/Yup)

**Required:**
- Replace all `any` with proper types
- Add runtime validation with Zod
- Use branded types for IDs

### 6.2 Test Coverage

**Current State:**
- ❌ No tests found
- ❌ No test infrastructure

**Required:**
```typescript
// Unit tests for scoring engine
describe('InvestorScoringEngine', () => {
  it('should score investors based on deal history', async () => {
    const target = createMockCompany()
    const investors = [createMockInvestor()]
    const deals = [createMockDeal()]
    
    const scores = await scoringEngine.scoreInvestors(target, investors, deals)
    
    expect(scores[0].overallScore).toBeGreaterThan(0)
    expect(scores[0].rationale.dealExamples).toHaveLength(1)
  })
})

// Integration tests for API providers
describe('OrbisAdapter', () => {
  it('should handle rate limiting gracefully', async () => {
    // Mock rate limit response
    // Verify retry logic
  })
})
```

### 6.3 Security

**Current State:**
- ✅ Secrets in .env (not in code)
- ⚠️ No secret rotation
- ❌ No audit logging for sensitive operations
- ❌ Potential SQL injection in Dynamics queries (OData injection)

**Issues Found:**
```typescript
// server/src/services/dynamics365Service.ts:207
$filter: `name eq '${account.name.replace(/'/g, "''")}'`
// ⚠️ Still vulnerable - should use parameterized queries
```

**Required:**
- Parameterized queries for all OData filters
- Audit logging for data access
- Secret rotation mechanism
- Input sanitization

### 6.4 Extensibility

**Current State:**
- ✅ Interface-based design helps
- ⚠️ Adding new provider requires code changes in multiple places

**Required Pattern:**
```typescript
// Provider registry
class ProviderRegistry {
  private providers = new Map<string, IDataProvider>()
  
  register(name: string, provider: IDataProvider): void {
    this.providers.set(name, provider)
  }
  
  get(name: string): IDataProvider {
    const provider = this.providers.get(name)
    if (!provider) {
      throw new Error(`Provider ${name} not found`)
    }
    return provider
  }
}

// Configuration-driven
const config = {
  providers: {
    companyData: ['orbis', 'capitaliq'], // Fallback chain
    dealData: ['pitchbook'],
  }
}
```

---

## 7. Prioritized Refactoring Plan

### Phase 1: Foundation (Weeks 1-2) - **CRITICAL**

1. **Domain Model Layer**
   - Create `domain/` with entities (Company, Investor, Deal, Financials)
   - Define value objects (Money, Address, etc.)
   - Implement domain services

2. **Provider Abstraction**
   - Define `IDataProvider` interfaces
   - Create adapter pattern structure
   - Implement provider registry

3. **Rate Limiting & Resilience**
   - Add rate limiter (bottleneck or similar)
   - Implement retry with exponential backoff
   - Add circuit breaker pattern

### Phase 2: Data Integration (Weeks 3-4) - **CRITICAL**

1. **Website Parser**
   - Implement structured website scraping
   - Extract imprint, team, business model
   - Legal entity identification

2. **Professional Data Providers**
   - Integrate Orbis API (company data)
   - Integrate S&P Capital IQ (financials)
   - Integrate PitchBook (deals, investors)

3. **Data Normalization**
   - Schema validation (Zod)
   - Normalize to domain models
   - Data quality scoring

### Phase 3: Business Logic (Weeks 5-6) - **HIGH PRIORITY**

1. **Investor Scoring Engine**
   - Implement multi-factor scoring
   - Deal history analysis
   - Mandate matching
   - Explainable rationale generation

2. **Company Matching**
   - Entity resolution (website → legal entity)
   - Group structure handling
   - Duplicate detection

### Phase 4: LLM Integration (Week 7) - **HIGH PRIORITY**

1. **Structured Prompting**
   - Template system
   - Structured output format
   - Function calling for data access

2. **Source Attribution**
   - Track data sources
   - Generate source lists
   - Assumption tracking

### Phase 5: Testing & Quality (Week 8) - **MEDIUM PRIORITY**

1. **Test Infrastructure**
   - Unit tests for scoring engine
   - Integration tests for providers
   - E2E tests for workflows

2. **Code Quality**
   - Remove all `any` types
   - Add runtime validation
   - Security audit

---

## 8. Specific Code Recommendations

### 8.1 Domain Models

**Create:** `server/src/domain/`

```typescript
// domain/company.ts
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
  ) {}
  
  getDisplayName(): string {
    return this.tradingName || this.legalName
  }
  
  isPublicCompany(): boolean {
    return this.legalForm === LegalForm.PUBLIC_LIMITED ||
           this.legalForm === LegalForm.STOCK_CORPORATION
  }
}

// domain/investor.ts
export class Investor {
  constructor(
    public readonly id: InvestorId,
    public readonly name: string,
    public readonly type: InvestorType,
    public readonly mandate: InvestmentMandate,
    public readonly dealHistory: Deal[],
  ) {}
  
  hasInvestedInSector(sector: Sector): boolean {
    return this.dealHistory.some(deal => 
      deal.targetSector === sector
    )
  }
  
  getAverageDealSize(): Money {
    // Calculate from deal history
  }
}
```

### 8.2 Provider Adapter Example

```typescript
// adapters/orbis/orbisAdapter.ts
export class OrbisAdapter implements ICompanyDataProvider {
  constructor(
    private config: OrbisConfig,
    private rateLimiter: RateLimiter,
    private httpClient: HttpClient,
  ) {}
  
  async searchCompanies(criteria: CompanySearchCriteria): Promise<CompanyProfile[]> {
    await this.rateLimiter.acquire()
    
    const response = await this.httpClient.post('/companies/search', {
      name: criteria.name,
      country: criteria.country,
      // ...
    })
    
    // Validate response
    const validated = OrbisResponseSchema.parse(response.data)
    
    // Normalize to domain model
    return validated.companies.map(company => 
      this.normalizeToCompanyProfile(company)
    )
  }
  
  private normalizeToCompanyProfile(orbisData: OrbisCompany): CompanyProfile {
    return {
      id: CompanyId.fromString(orbisData.bvdId),
      legalName: orbisData.name,
      legalForm: this.mapLegalForm(orbisData.legalForm),
      headquarters: {
        country: orbisData.country,
        city: orbisData.city,
        address: orbisData.address,
      },
      identifiers: {
        orbisId: orbisData.bvdId,
        registrationNumber: orbisData.registrationNumber,
        vatNumber: orbisData.vatNumber,
      },
      // ...
    }
  }
}
```

### 8.3 Scoring Engine Example

```typescript
// services/investorScoringEngine.ts
export class InvestorScoringEngine {
  constructor(
    private dealDataProvider: IDealDataProvider,
    private config: ScoringConfig,
  ) {}
  
  async scoreInvestor(
    target: Company,
    investor: Investor,
  ): Promise<InvestorMatchScore> {
    // Fetch relevant deals
    const relevantDeals = await this.dealDataProvider.getInvestorDeals(
      investor.id,
      {
        sector: target.sector,
        minDealSize: target.revenue ? target.revenue * 0.5 : undefined,
        maxDealSize: target.revenue ? target.revenue * 2.0 : undefined,
        country: target.headquarters.country,
      }
    )
    
    // Calculate scores
    const scores = {
      mandate: this.scoreMandate(target, investor, relevantDeals),
      sector: this.scoreSector(target, investor),
      size: this.scoreSize(target, investor),
      geography: this.scoreGeography(target, investor),
      stage: this.scoreStage(target, investor),
      ownership: this.scoreOwnership(target, investor),
    }
    
    // Build rationale
    const rationale = this.buildRationale(target, investor, relevantDeals, scores)
    
    return {
      investor,
      overallScore: this.calculateOverallScore(scores),
      categoryScores: scores,
      rationale,
      confidence: this.calculateConfidence(relevantDeals),
      sources: [
        { provider: 'pitchbook', entity: investor.id, timestamp: new Date() },
      ],
    }
  }
  
  private buildRationale(
    target: Company,
    investor: Investor,
    deals: Deal[],
    scores: CategoryScores,
  ): Rationale {
    const strengths: string[] = []
    const concerns: string[] = []
    const dealExamples: Deal[] = []
    
    // Mandate rationale
    if (scores.mandate >= 80) {
      strengths.push(
        `Starke Übereinstimmung: ${deals.length} ähnliche Deals in den letzten 3 Jahren`
      )
      dealExamples.push(...deals.slice(0, 3))
    } else if (scores.mandate < 50) {
      concerns.push(
        `Keine ähnlichen Deals in der Historie. Mandat möglicherweise nicht passend.`
      )
    }
    
    // Sector rationale
    if (scores.sector >= 70) {
      strengths.push(
        `Aktiver Investor in ${target.sector} mit ${investor.dealHistory.filter(d => d.targetSector === target.sector).length} Deals`
      )
    }
    
    // Size rationale
    if (scores.size >= 70) {
      const avgDealSize = investor.getAverageDealSize()
      strengths.push(
        `Typische Deal-Größe (${avgDealSize.format()}) passt zu Zielunternehmen (${target.revenue?.format()})`
      )
    } else if (scores.size < 50) {
      concerns.push(
        `Deal-Größe außerhalb des typischen Bereichs`
      )
    }
    
    return { strengths, concerns, dealExamples }
  }
}
```

---

## 9. Compliance & Audit

### 9.1 Data Lineage

**Required:**
```typescript
interface DataLineage {
  source: DataSource
  timestamp: Date
  transformation: string // What was done
  confidence: number
  quality: DataQuality
}

class DataLineageTracker {
  private lineage: DataLineage[] = []
  
  track(source: DataSource, transformation: string): void {
    this.lineage.push({
      source,
      timestamp: new Date(),
      transformation,
      confidence: source.confidence,
      quality: this.assessQuality(source),
    })
  }
  
  getLineage(): DataLineage[] {
    return [...this.lineage]
  }
}
```

### 9.2 Audit Logging

**Required:**
```typescript
interface AuditLog {
  timestamp: Date
  userId: string
  action: 'search' | 'export' | 'analyze'
  entity: string // Company ID, Investor ID
  dataAccessed: string[] // Which fields
  sources: DataSource[]
  complianceFlags: ComplianceFlag[]
}

class AuditLogger {
  async logAccess(log: AuditLog): Promise<void> {
    // Store in audit database
    // Check compliance rules
    // Alert on violations
  }
}
```

---

## 10. Conclusion

### Summary

Elli AI has a **solid architectural foundation** but requires **significant refactoring** to meet professional M&A requirements. The current implementation is a **prototype** that demonstrates concepts but lacks:

1. **Professional data integration** (Orbis, Capital IQ, PitchBook)
2. **Sophisticated investor matching** (deal history, mandate analysis)
3. **Structured website parsing** (imprint, team, business model)
4. **Explainable outputs** (source attribution, rationale)
5. **Production resilience** (rate limiting, retries, circuit breakers)

### Recommended Next Steps

1. **Immediate (Week 1):**
   - Implement provider abstraction layer
   - Add rate limiting and retry logic
   - Create domain model layer

2. **Short-term (Weeks 2-4):**
   - Integrate first professional data provider (Orbis or Capital IQ)
   - Implement website parser
   - Build investor scoring engine

3. **Medium-term (Weeks 5-8):**
   - Integrate deal data provider (PitchBook)
   - Refactor LLM prompting for structured data
   - Add comprehensive testing

### Risk Assessment

**High Risk Areas:**
- ❌ No fallback if professional APIs unavailable
- ❌ LLM hallucinations without data grounding
- ❌ No audit trail for compliance
- ❌ Missing error handling for edge cases

**Mitigation:**
- Implement graceful degradation
- Add data validation and quality checks
- Build comprehensive audit logging
- Add extensive error handling

---

**Review Status:** ✅ Complete  
**Next Review:** After Phase 1 implementation

