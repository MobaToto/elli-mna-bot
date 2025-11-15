/**
 * Zentrale Type-Definitionen für Elli AI
 */

// ============================================================================
// Common Types
// ============================================================================

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  errors?: ValidationError[]
}

export interface ValidationError {
  field: string
  message: string
}

export interface PaginationParams {
  page?: number
  limit?: number
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ============================================================================
// Conversation Types
// ============================================================================

export interface Message {
  id: string
  role: 'user' | 'elli' | 'system'
  content: string
  timestamp: Date
  metadata?: MessageMetadata
}

export interface MessageMetadata {
  intent?: IntentType
  confidence?: number
  sources?: string[]
  actionTaken?: string
  context?: Record<string, any>
}

export type IntentType = 
  | 'investor_search'
  | 'company_research'
  | 'crm_enrichment'
  | 'general'
  | 'help'
  | 'unknown'

export interface ConversationContext {
  sessionId: string
  messages: Message[]
  currentTask?: TaskType
  metadata?: Record<string, any>
}

export type TaskType = 
  | 'investor-search'
  | 'company-research'
  | 'crm-enrichment'
  | 'general'

// ============================================================================
// AI Service Types
// ============================================================================

export interface AIConfig {
  provider: 'openai' | 'azure-openai'
  model: string
  temperature?: number
  maxTokens?: number
}

export interface AIResponse {
  content: string
  model: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  finishReason?: string
}

export interface PromptSuggestion {
  id: string
  title: string
  description: string
  prompt: string
  category: string
  usageCount: number
  successRate: number
  tags: string[]
  createdAt: Date
  lastUsed?: Date
}

// ============================================================================
// Investor Research Types
// ============================================================================

export interface InvestorSearchCriteria {
  targetCompany?: string
  industries?: string[]
  investmentSize?: {
    min: number
    max: number
  }
  regions?: string[]
  investmentStage?: string[]
  excludeCompanies?: string[]
}

export interface InvestorProfile {
  accountId: string
  name: string
  type: 'strategic' | 'financial' | 'corporate'
  industries: string[]
  investmentSize: {
    min: number
    max: number
  }
  regions: string[]
  portfolioCompanies?: string[]
  investmentFocus?: string[]
  confidence: number
  source: 'dynamics365' | 'manual' | 'external'
}

// ============================================================================
// Company Research Types
// ============================================================================

export interface CompanySearchCriteria {
  query: string
  industry?: string
  location?: string
  size?: {
    min?: number
    max?: number
  }
  keywords?: string[]
  excludeKeywords?: string[]
  filters?: Record<string, any>
}

export interface CompanySearchResult {
  id: string
  name: string
  website?: string
  industry?: string
  location?: string
  description?: string
  employees?: number
  revenue?: number
  contacts?: ContactSearchResult[]
  sources: string[]
  confidence: number
  metadata?: Record<string, any>
}

export interface ContactSearchResult {
  id: string
  name: string
  email?: string
  phone?: string
  title?: string
  company?: string
  linkedin?: string
  sources: string[]
  confidence: number
}

// ============================================================================
// CRM Enrichment Types
// ============================================================================

export interface CRMEnrichmentData {
  accounts: CRMAccount[]
  contacts: CRMContact[]
}

export interface CRMAccount {
  name: string
  industryCode?: number
  city?: string
  country?: string
  website?: string
  revenue?: number
  description?: string
  metadata?: Record<string, any>
}

export interface CRMContact {
  fullName: string
  email?: string
  phone?: string
  title?: string
  companyName?: string
  accountId?: string
  metadata?: Record<string, any>
}

export interface CRMEnrichmentResult {
  imported: {
    accounts: number
    contacts: number
  }
  errors: {
    accounts: number
    contacts: number
    details: ErrorDetail[]
  }
  duplicates: {
    accounts: number
    contacts: number
  }
}

export interface ErrorDetail {
  type: 'account' | 'contact'
  data: any
  error: string
}

// ============================================================================
// Dynamics 365 Types
// ============================================================================

export interface DynamicsConfig {
  environmentUrl: string
  clientId: string
  clientSecret: string
  tenantId: string
  apiVersion?: string
}

export interface DynamicsAccount {
  accountid: string
  name: string
  industrycode?: number
  address1_city?: string
  address1_country?: string
  websiteurl?: string
  revenue?: number
  description?: string
}

export interface DynamicsContact {
  contactid: string
  fullname: string
  emailaddress1?: string
  telephone1?: string
  jobtitle?: string
  companyname?: string
  parentcustomerid?: string
}

// ============================================================================
// Web Crawler Types
// ============================================================================

export interface CrawlerConfig {
  googleSearchApiKey?: string
  googleSearchEngineId?: string
  rateLimit?: number
  timeout?: number
}

export interface CrawlerResult {
  success: boolean
  data: any[]
  errors?: string[]
  metadata?: {
    source: string
    timestamp: Date
    query: string
  }
}

