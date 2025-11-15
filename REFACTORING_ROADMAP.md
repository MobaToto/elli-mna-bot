# Elli AI - Refactoring Roadmap
## Implementation Plan for Production-Ready M&A Assistant

---

## Overview

This roadmap outlines the step-by-step implementation plan to transform Elli from a prototype into a production-ready M&A assistant for Big4 transaction advisory teams.

**Timeline:** 8 weeks  
**Priority:** Critical for production deployment

---

## Phase 1: Foundation & Infrastructure (Weeks 1-2)

### 1.1 Domain Model Layer

**Goal:** Create clean domain models separate from data access

**Tasks:**
- [ ] Create `server/src/domain/` directory structure
- [ ] Implement core entities:
  - `Company` (with legal entity, identifiers, business model)
  - `Investor` (with mandate, deal history)
  - `Deal` (with structure, valuation, parties)
  - `FinancialData` (with historical periods, ratios)
  - `OwnershipStructure` (with beneficial owners, subsidiaries)
- [ ] Create value objects:
  - `Money` (with currency, formatting)
  - `Address` (with country, city, validation)
  - `CompanyId` (branded type)
  - `InvestorId` (branded type)
- [ ] Implement domain services:
  - `CompanyMatchingService` (entity resolution)
  - `FinancialAnalysisService` (ratio calculations)

**Deliverables:**
- Domain models with business logic
- Type-safe IDs and value objects
- Unit tests for domain logic

### 1.2 Provider Abstraction

**Goal:** Decouple from specific APIs, enable provider switching

**Tasks:**
- [ ] Define provider interfaces:
  - `ICompanyDataProvider`
  - `IFinancialDataProvider`
  - `IDealDataProvider`
  - `IContactEnrichmentProvider`
- [ ] Create adapter base classes
- [ ] Implement provider registry
- [ ] Add provider configuration system
- [ ] Create provider health checks

**Deliverables:**
- Provider interfaces
- Adapter pattern structure
- Provider registry with dependency injection

### 1.3 Resilience & Rate Limiting

**Goal:** Handle API failures and rate limits gracefully

**Tasks:**
- [ ] Install rate limiting library (bottleneck or similar)
- [ ] Implement per-provider rate limiters
- [ ] Add retry logic with exponential backoff
- [ ] Implement circuit breaker pattern
- [ ] Add timeout handling
- [ ] Create fallback strategies

**Deliverables:**
- `RateLimitedApiClient` wrapper
- `CircuitBreaker` implementation
- Retry middleware
- Configuration for each provider

**Code Example:**
```typescript
// infrastructure/resilience/rateLimitedClient.ts
export class RateLimitedApiClient {
  constructor(
    private rateLimiter: RateLimiter,
    private circuitBreaker: CircuitBreaker,
    private retryConfig: RetryConfig,
  ) {}
  
  async request<T>(config: RequestConfig): Promise<T> {
    return this.circuitBreaker.execute(async () => {
      await this.rateLimiter.acquire()
      return retry(
        () => this.executeRequest<T>(config),
        this.retryConfig
      )
    })
  }
}
```

---

## Phase 2: Data Integration (Weeks 3-4)

### 2.1 Website Parser

**Goal:** Extract structured company information from websites

**Tasks:**
- [ ] Install HTML parsing library (cheerio)
- [ ] Implement website fetcher with proper headers
- [ ] Create imprint extractor:
  - Legal name, address
  - Registration numbers
  - VAT numbers
  - Managing directors
- [ ] Implement business model extractor:
  - Products/services from product pages
  - Target customers from marketing pages
  - Value proposition
- [ ] Create team extractor:
  - Executive team
  - Board members
  - Key personnel
- [ ] Add location extractor
- [ ] Implement identifier extraction (DUNS, etc.)

**Deliverables:**
- `WebsiteParser` service
- Structured `WebsiteParseResult` type
- Tests with real websites

**Code Example:**
```typescript
// services/websiteParser.ts
export class WebsiteParser {
  async parseCompanyWebsite(url: string): Promise<WebsiteParseResult> {
    const html = await this.fetchWebsite(url)
    const $ = cheerio.load(html)
    
    return {
      companyName: this.extractCompanyName($),
      legal: await this.extractImprint(url),
      businessModel: this.extractBusinessModel($),
      team: this.extractTeam($),
      locations: this.extractLocations($),
      extractedIdentifiers: await this.extractIdentifiers($, url),
    }
  }
}
```

### 2.2 Professional Data Provider Integration

**Goal:** Integrate Orbis, Capital IQ, and PitchBook

**Priority Order:**
1. **Orbis** (company data, ownership) - Most critical
2. **Capital IQ** (financials) - High priority
3. **PitchBook** (deals, investors) - High priority

**Tasks for Each Provider:**

#### Orbis Integration
- [ ] Obtain API credentials and documentation
- [ ] Create `OrbisAdapter` implementing `ICompanyDataProvider`
- [ ] Implement company search
- [ ] Implement company details retrieval
- [ ] Implement ownership structure retrieval
- [ ] Add response validation (Zod schemas)
- [ ] Normalize to domain models
- [ ] Add error handling and fallbacks

#### Capital IQ Integration
- [ ] Create `CapitalIQAdapter` implementing `IFinancialDataProvider`
- [ ] Implement financial data retrieval:
  - Historical financials (P&L, Balance Sheet, Cash Flow)
  - Key ratios (margins, leverage, growth rates)
  - Peer universe
- [ ] Add data validation
- [ ] Normalize to `FinancialData` domain model

#### PitchBook Integration
- [ ] Create `PitchBookAdapter` implementing `IDealDataProvider`
- [ ] Implement deal search:
  - By company, sector, geography, size
  - Filter by deal type (M&A, PE, VC)
- [ ] Implement investor profile retrieval:
  - Mandate, focus areas, ticket size
  - Historical deal track record
- [ ] Add deal history retrieval for companies

**Deliverables:**
- Three provider adapters
- Response validation schemas
- Normalization to domain models
- Integration tests

### 2.3 Data Normalization & Quality

**Goal:** Ensure consistent data models across providers

**Tasks:**
- [ ] Create Zod schemas for each provider's response
- [ ] Implement normalization functions
- [ ] Add data quality scoring:
  - Completeness (which fields are present)
  - Confidence (source reliability)
  - Freshness (data age)
- [ ] Implement data merging (multiple sources)
- [ ] Add conflict resolution logic

**Deliverables:**
- Validation schemas
- Normalization layer
- Data quality assessment
- Merge strategies

---

## Phase 3: Business Logic (Weeks 5-6)

### 3.1 Investor Scoring Engine

**Goal:** Sophisticated, explainable investor matching

**Tasks:**
- [ ] Create `InvestorScoringEngine` service
- [ ] Implement multi-factor scoring:
  - Mandate matching (40% weight)
  - Sector alignment (25% weight)
  - Size fit (15% weight)
  - Geography (10% weight)
  - Stage preference (5% weight)
  - Ownership preference (5% weight)
- [ ] Add deal history analysis:
  - Find similar deals
  - Calculate recency score
  - Analyze deal success (if available)
- [ ] Implement rationale generation:
  - Strengths (why investor fits)
  - Concerns (potential issues)
  - Deal examples (similar transactions)
- [ ] Add confidence calculation
- [ ] Make weights configurable

**Deliverables:**
- `InvestorScoringEngine` with tests
- Configurable scoring weights
- Explainable rationale generation

**Code Example:**
```typescript
// services/investorScoringEngine.ts
export class InvestorScoringEngine {
  async scoreInvestor(
    target: Company,
    investor: Investor,
    dealHistory: Deal[]
  ): Promise<InvestorMatchScore> {
    const relevantDeals = this.findRelevantDeals(target, investor, dealHistory)
    
    return {
      investor,
      overallScore: this.calculateOverallScore(target, investor, relevantDeals),
      categoryScores: {
        mandate: this.scoreMandate(target, investor, relevantDeals),
        sector: this.scoreSector(target, investor),
        size: this.scoreSize(target, investor),
        geography: this.scoreGeography(target, investor),
        stage: this.scoreStage(target, investor),
        ownership: this.scoreOwnership(target, investor),
      },
      rationale: this.buildRationale(target, investor, relevantDeals),
      confidence: this.calculateConfidence(relevantDeals),
      sources: this.getSources(investor),
    }
  }
}
```

### 3.2 Company Matching & Entity Resolution

**Goal:** Match website to legal entity, handle group structures

**Tasks:**
- [ ] Create `CompanyMatchingService`
- [ ] Implement entity resolution:
  - Website → Legal entity via identifiers
  - Handle multiple entities (group structure)
  - Resolve conflicts between sources
- [ ] Add fuzzy matching for company names
- [ ] Implement group structure detection
- [ ] Handle subsidiaries and parent companies

**Deliverables:**
- Entity resolution service
- Group structure handling
- Conflict resolution logic

### 3.3 Edge Case Handling

**Goal:** Robust handling of incomplete/ambiguous data

**Tasks:**
- [ ] Handle missing financial data
- [ ] Handle conflicting data from multiple sources
- [ ] Handle ambiguous company matching
- [ ] Handle multiple legal entities
- [ ] Add data quality warnings
- [ ] Implement fallback strategies

**Deliverables:**
- Edge case handlers
- Data quality warnings
- Fallback strategies

---

## Phase 4: LLM Integration (Week 7)

### 4.1 Structured Prompting

**Goal:** Ground LLM responses in structured data

**Tasks:**
- [ ] Create prompt template system
- [ ] Build structured context builder:
  - Company profile
  - Financials
  - Investors with scores
  - Deals
  - Sources
- [ ] Implement structured output format (JSON)
- [ ] Add function calling for data access
- [ ] Create response parser and validator

**Deliverables:**
- Template system
- Structured prompt builder
- JSON response parser

**Code Example:**
```typescript
// services/structuredAIService.ts
export class StructuredAIService {
  async generateAnalysis(
    query: string,
    context: StructuredContext
  ): Promise<AnalysisResponse> {
    const prompt = this.buildStructuredPrompt(query, context)
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: this.getSystemPrompt() },
        { role: 'user', content: prompt },
      ],
      response_format: { type: 'json_object' },
    })
    
    const analysis = AnalysisResponseSchema.parse(
      JSON.parse(completion.choices[0].message.content)
    )
    
    return {
      ...analysis,
      sources: context.sources,
      assumptions: context.assumptions,
    }
  }
}
```

### 4.2 Source Attribution

**Goal:** Track and display data sources

**Tasks:**
- [ ] Create `DataSource` tracking system
- [ ] Track sources for each data point
- [ ] Generate source lists in responses
- [ ] Add assumption tracking
- [ ] Implement data lineage

**Deliverables:**
- Source tracking system
- Source attribution in responses
- Assumption logging

---

## Phase 5: Testing & Quality (Week 8)

### 5.1 Test Infrastructure

**Tasks:**
- [ ] Set up Jest/Vitest
- [ ] Create test utilities and mocks
- [ ] Write unit tests:
  - Scoring engine
  - Data normalization
  - Entity resolution
- [ ] Write integration tests:
  - Provider adapters
  - End-to-end workflows
- [ ] Add test coverage reporting

**Deliverables:**
- Test suite with >80% coverage
- Mock providers for testing
- Integration test suite

### 5.2 Code Quality

**Tasks:**
- [ ] Remove all `any` types
- [ ] Add runtime validation (Zod)
- [ ] Fix security issues:
  - OData injection vulnerabilities
  - Input sanitization
- [ ] Add comprehensive error handling
- [ ] Improve logging
- [ ] Add performance monitoring

**Deliverables:**
- Type-safe codebase
- Security audit passed
- Performance benchmarks

---

## Implementation Priorities

### Critical (Must Have)
1. ✅ Provider abstraction layer
2. ✅ Rate limiting and retry logic
3. ✅ Orbis integration (company data)
4. ✅ Investor scoring engine
5. ✅ Website parser

### High Priority (Should Have)
1. Capital IQ integration (financials)
2. PitchBook integration (deals)
3. Structured LLM prompting
4. Source attribution

### Medium Priority (Nice to Have)
1. Contact enrichment APIs
2. Advanced entity resolution
3. Comprehensive test coverage
4. Performance optimization

---

## Success Metrics

**Technical:**
- ✅ All professional data providers integrated
- ✅ Investor scoring accuracy >85%
- ✅ API error rate <1%
- ✅ Response time <10s for full analysis
- ✅ Test coverage >80%

**Business:**
- ✅ Explainable investor recommendations
- ✅ Complete source attribution
- ✅ Handles edge cases gracefully
- ✅ Production-ready for M&A team use

---

## Risk Mitigation

**Risks:**
1. **API availability** → Implement fallbacks and caching
2. **Data quality** → Add quality scoring and warnings
3. **LLM hallucinations** → Ground in structured data, validate outputs
4. **Compliance** → Audit logging, data lineage tracking

---

**Status:** 📋 Ready for Implementation  
**Next Step:** Begin Phase 1.1 - Domain Model Layer

