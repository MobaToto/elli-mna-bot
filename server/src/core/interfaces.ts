/**
 * Zentrale Interfaces für Elli AI Module
 * 
 * Diese Interfaces definieren die Contracts zwischen den Modulen
 */

import type {
  Message,
  ConversationContext,
  IntentType,
  InvestorSearchCriteria,
  InvestorProfile,
  CompanySearchCriteria,
  CompanySearchResult,
  CRMEnrichmentData,
  CRMEnrichmentResult,
  AIResponse,
  PromptSuggestion,
} from './types.js'

// ============================================================================
// Conversation Module Interface
// ============================================================================

export interface IConversationService {
  /**
   * Verarbeitet eine eingehende Nachricht
   */
  handleMessage(
    message: string,
    context?: ConversationContext
  ): Promise<Message>

  /**
   * Erkennt die Absicht einer Nachricht
   */
  detectIntent(message: string): IntentType

  /**
   * Ruft den Conversation-Kontext ab
   */
  getContext(sessionId: string): Promise<ConversationContext | null>

  /**
   * Speichert den Conversation-Kontext
   */
  saveContext(context: ConversationContext): Promise<void>
}

// ============================================================================
// AI Service Interface
// ============================================================================

export interface IAIService {
  /**
   * Generiert eine AI-Antwort
   */
  generateResponse(
    message: string,
    context?: Record<string, any>,
    suggestions?: PromptSuggestion[]
  ): Promise<AIResponse>

  /**
   * Baut einen System-Prompt
   */
  buildSystemPrompt(
    context?: Record<string, any>,
    suggestions?: PromptSuggestion[]
  ): string

  /**
   * Prüft ob AI-Service verfügbar ist
   */
  isAvailable(): Promise<boolean>
}

// ============================================================================
// Investor Research Module Interface
// ============================================================================

export interface IInvestorResearchService {
  /**
   * Sucht strategische Investoren
   */
  searchInvestors(
    criteria: InvestorSearchCriteria
  ): Promise<InvestorProfile[]>

  /**
   * Ruft Investor-Details ab
   */
  getInvestorDetails(accountId: string): Promise<InvestorProfile | null>

  /**
   * Validiert Suchkriterien
   */
  validateCriteria(criteria: InvestorSearchCriteria): {
    valid: boolean
    errors: string[]
  }
}

// ============================================================================
// Company Research Module Interface
// ============================================================================

export interface ICompanyResearchService {
  /**
   * Recherchiert Firmen
   */
  researchCompanies(
    criteria: CompanySearchCriteria
  ): Promise<CompanySearchResult[]>

  /**
   * Ruft Firmendetails ab
   */
  getCompanyDetails(companyId: string): Promise<CompanySearchResult | null>

  /**
   * Findet Kontakte für eine Firma
   */
  findContactsForCompany(
    companyName: string,
    filters?: {
      titles?: string[]
      departments?: string[]
    }
  ): Promise<CompanySearchResult['contacts']>

  /**
   * Validiert Suchkriterien
   */
  validateCriteria(criteria: CompanySearchCriteria): {
    valid: boolean
    errors: string[]
  }
}

// ============================================================================
// CRM Enrichment Module Interface
// ============================================================================

export interface ICRMEnrichmentService {
  /**
   * Reichert CRM mit Daten an
   */
  enrichCRM(data: CRMEnrichmentData): Promise<CRMEnrichmentResult>

  /**
   * Validiert Daten vor Import
   */
  validateData(data: CRMEnrichmentData): Promise<{
    valid: boolean
    errors: string[]
    warnings: string[]
  }>

  /**
   * Prüft auf Duplikate
   */
  checkDuplicates(data: CRMEnrichmentData): Promise<{
    accounts: string[]
    contacts: string[]
  }>
}

// ============================================================================
// Prompt Learning Module Interface
// ============================================================================

export interface IPromptLearningService {
  /**
   * Ruft Prompt-Vorschläge ab
   */
  getSuggestions(category?: string): Promise<PromptSuggestion[]>

  /**
   * Fügt einen neuen Prompt hinzu
   */
  addPrompt(prompt: Omit<PromptSuggestion, 'id' | 'createdAt' | 'usageCount' | 'successRate'>): Promise<string>

  /**
   * Zeichnet Nutzung auf
   */
  recordUsage(promptId: string, success: boolean): Promise<void>

  /**
   * Findet ähnliche Prompts
   */
  findSimilarPrompts(query: string, limit?: number): Promise<PromptSuggestion[]>
}

// ============================================================================
// Dynamics 365 Service Interface
// ============================================================================

export interface IDynamics365Service {
  /**
   * Initialisiert die Verbindung
   */
  initialize(config: any): Promise<boolean>

  /**
   * Testet die Verbindung
   */
  testConnection(): Promise<boolean>

  /**
   * Sucht strategische Investoren
   */
  findStrategicInvestors(
    targetCompany: string,
    criteria?: {
      industries?: string[]
      investmentSize?: { min: number; max: number }
      regions?: string[]
    }
  ): Promise<any[]>

  /**
   * Sucht Accounts
   */
  findAccounts(filter: string): Promise<any[]>

  /**
   * Erstellt/Aktualisiert Account
   */
  upsertAccount(account: any): Promise<any>

  /**
   * Erstellt/Aktualisiert Contact
   */
  upsertContact(contact: any, accountId?: string): Promise<any>

  /**
   * Batch-Import von Accounts
   */
  batchImportAccounts(accounts: any[]): Promise<{ imported: number; errors: number }>

  /**
   * Batch-Import von Contacts
   */
  batchImportContacts(
    contacts: any[],
    accountMapping?: Map<string, string>
  ): Promise<{ imported: number; errors: number }>
}

// ============================================================================
// Web Crawler Service Interface
// ============================================================================

export interface IWebCrawlerService {
  /**
   * Recherchiert Firmen
   */
  researchCompanies(query: string, criteria?: any): Promise<CompanySearchResult[]>

  /**
   * Findet Kontakte
   */
  findContactsForCompany(companyName: string, filters?: any): Promise<CompanySearchResult['contacts']>

  /**
   * Ruft Firmendetails ab
   */
  getCompanyDetails(companyName: string): Promise<CompanySearchResult | null>
}

// ============================================================================
// Orbis Service Interface
// ============================================================================

export interface IOrbisService {
  /**
   * Initialisiert die Verbindung
   */
  initialize(config: any): Promise<boolean>

  /**
   * Testet die Verbindung
   */
  testConnection(): Promise<boolean>

  /**
   * Sucht Unternehmen
   */
  searchCompanies(criteria: any): Promise<any[]>

  /**
   * Ruft Firmendetails ab
   */
  getCompanyDetails(companyId: string): Promise<any | null>

  /**
   * Ruft Finanzdaten ab
   */
  getCompanyFinancials(companyId: string, year?: number): Promise<any>

  /**
   * Ruft Eigentümerstruktur ab
   */
  getOwnershipStructure(companyId: string): Promise<any>
}

