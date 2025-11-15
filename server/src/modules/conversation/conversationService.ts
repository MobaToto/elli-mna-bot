/**
 * Conversation Service
 * 
 * Verantwortlich für:
 * - Message-Handling
 * - Intent-Erkennung
 * - Conversation-Routing
 */

import type {
  Message,
  ConversationContext,
  IntentType,
} from '../../core/types.js'
import type {
  IConversationService,
  IAIService,
  IInvestorResearchService,
  ICompanyResearchService,
  ICRMEnrichmentService,
  IPromptLearningService,
} from '../../core/interfaces.js'
import { logger } from '../../core/logger.js'
import { ConversationError } from '../../core/errors.js'

export class ConversationService implements IConversationService {
  constructor(
    private aiService: IAIService,
    private investorResearchService: IInvestorResearchService,
    private companyResearchService: ICompanyResearchService,
    private crmEnrichmentService: ICRMEnrichmentService,
    private promptLearningService: IPromptLearningService
  ) {}

  async handleMessage(
    message: string,
    context?: ConversationContext
  ): Promise<Message> {
    try {
      logger.info('conversation', 'Verarbeite Nachricht', { messageLength: message.length })

      // Erkenne Intent
      const intent = this.detectIntent(message)
      logger.debug('conversation', 'Intent erkannt', { intent })

      // Lade relevante Prompt-Vorschläge
      const suggestions = await this.promptLearningService.findSimilarPrompts(message, 3)

      // Generiere Antwort basierend auf Intent
      let responseContent: string

      switch (intent) {
        case 'investor_search':
          responseContent = await this.handleInvestorSearch(message, context)
          break
        case 'company_research':
          responseContent = await this.handleCompanyResearch(message, context)
          break
        case 'crm_enrichment':
          responseContent = await this.handleCRMEnrichment(message, context)
          break
        default:
          responseContent = await this.handleGeneralMessage(message, context, suggestions)
      }

      // Lerne aus der Interaktion
      if (suggestions.length > 0) {
        await this.promptLearningService.recordUsage(suggestions[0].id, true)
      }

      // Erstelle Message-Objekt
      const responseMessage: Message = {
        id: this.generateMessageId(),
        role: 'elli',
        content: responseContent,
        timestamp: new Date(),
        metadata: {
          intent,
          confidence: this.calculateIntentConfidence(message, intent),
        },
      }

      logger.info('conversation', 'Nachricht verarbeitet', { messageId: responseMessage.id, intent })

      return responseMessage
    } catch (error: any) {
      logger.error('conversation', 'Fehler bei Message-Verarbeitung', error)
      throw new ConversationError('Fehler bei der Verarbeitung der Nachricht', { originalError: error.message })
    }
  }

  detectIntent(message: string): IntentType {
    const lowerMessage = message.toLowerCase()

    // Komplexe Analysen als 'general' behandeln (höhere Priorität)
    if (
      lowerMessage.includes('analysiere') ||
      lowerMessage.includes('analyse') ||
      lowerMessage.includes('due diligence') ||
      lowerMessage.includes('bewerte') ||
      (lowerMessage.includes('identifiziere') && (lowerMessage.includes('unternehmen') || lowerMessage.includes('firma')))
    ) {
      // Wenn es um Unternehmensanalyse geht, als general behandeln
      return 'general'
    }

    // Investor Search - erweitert (nur wenn klar als Investorensuche formuliert)
    if (
      (lowerMessage.includes('investor') ||
      lowerMessage.includes('investoren') ||
      lowerMessage.includes('strategisch') ||
      lowerMessage.includes('kapitalgeber') ||
      lowerMessage.includes('finanzierung') ||
      lowerMessage.includes('equity') ||
      lowerMessage.includes('beteiligung')) &&
      !lowerMessage.includes('analysiere') &&
      !lowerMessage.includes('identifiziere')
    ) {
      return 'investor_search'
    }

    // Company Research - erweitert
    if (
      lowerMessage.includes('firmen') ||
      lowerMessage.includes('recherch') ||
      lowerMessage.includes('unternehmen') ||
      lowerMessage.includes('suche firmen') ||
      lowerMessage.includes('zielunternehmen') ||
      lowerMessage.includes('target company') ||
      lowerMessage.includes('potenzielle ziele')
    ) {
      return 'company_research'
    }

    // CRM Enrichment
    if (
      lowerMessage.includes('crm') ||
      lowerMessage.includes('import') ||
      lowerMessage.includes('anreicher') ||
      lowerMessage.includes('daten import') ||
      lowerMessage.includes('dynamics')
    ) {
      return 'crm_enrichment'
    }

    // Help
    if (
      lowerMessage.includes('hilfe') ||
      lowerMessage.includes('help') ||
      lowerMessage.includes('was kannst du') ||
      lowerMessage.includes('funktionen')
    ) {
      return 'help'
    }

    // M&A-spezifische Fragen werden als 'general' behandelt, aber mit besserem Context
    // (Due Diligence, Synergien, Marktanalyse, Bewertung, etc.)
    return 'general'
  }

  async getContext(sessionId: string): Promise<ConversationContext | null> {
    // TODO: Implementiere Context-Speicherung (z.B. in Memory, Redis, DB)
    logger.debug('conversation', 'Context abgerufen', { sessionId })
    return null
  }

  async saveContext(context: ConversationContext): Promise<void> {
    // TODO: Implementiere Context-Speicherung
    logger.debug('conversation', 'Context gespeichert', { sessionId: context.sessionId })
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private async handleInvestorSearch(
    message: string,
    context?: ConversationContext
  ): Promise<string> {
    try {
      // Extrahiere Suchkriterien
      const criteria = this.extractInvestorCriteria(message)

      if (!criteria.targetCompany && !criteria.industries?.length) {
        return `**Investorensuche - Kriterien erforderlich**

Bitte spezifizieren Sie mindestens eines der folgenden Kriterien:
- Zielunternehmen (Name oder Branche)
- Branche/Industrie
- Investitionsgröße (EUR-Bereich)
- Geografische Präferenzen

Beispiel: "Suche strategische Investoren für ein FinTech-Unternehmen mit 50-100 Mio. EUR Umsatz"`

      }

      // Führe Recherche durch
      const investors = await this.investorResearchService.searchInvestors(criteria)

      if (investors.length === 0) {
        return `**Investorensuche - Keine Ergebnisse**

Ich habe keine passenden Investoren in unserem CRM-System gefunden, die Ihren Kriterien entsprechen.

**Empfehlungen:**
- Erweitern Sie die Suchkriterien (z.B. größerer Branchenbereich)
- Prüfen Sie alternative Investorentypen (strategisch vs. finanziell)
- Nutzen Sie die Web-Recherche für zusätzliche Quellen

Soll ich eine erweiterte Recherche im Web durchführen?`
      }

      // Formatiere Antwort
      return this.formatInvestorResults(investors)
    } catch (error: any) {
      logger.error('conversation', 'Fehler bei Investorensuche', error)
      
      // Professionellere Fehlermeldung mit Handlungsempfehlung
      return `**Investorensuche - Technischer Fehler**

Es ist ein Fehler bei der Verbindung zum CRM-System aufgetreten. 

**Mögliche Ursachen:**
- Dynamics 365 Verbindung nicht konfiguriert
- Temporäre Verbindungsprobleme

**Alternative:**
Ich kann eine Web-Recherche nach strategischen Investoren durchführen. Soll ich fortfahren?`
    }
  }

  private async handleCompanyResearch(
    message: string,
    context?: ConversationContext
  ): Promise<string> {
    try {
      // Extrahiere Suchkriterien
      const criteria = this.extractCompanyCriteria(message)

      // Führe Recherche durch
      const companies = await this.companyResearchService.researchCompanies(criteria)

      if (companies.length === 0) {
        return `**Firmenrecherche - Keine Ergebnisse**

Ich habe keine Zielunternehmen gefunden, die Ihren Kriterien entsprechen.

**Empfehlungen:**
- Erweitern Sie die Suchkriterien (z.B. größerer Branchenbereich)
- Verwenden Sie alternative Suchbegriffe
- Prüfen Sie alternative Standorte oder Regionen

Soll ich die Recherche mit angepassten Kriterien wiederholen?`
      }

      // Formatiere Antwort
      return this.formatCompanyResults(companies)
    } catch (error: any) {
      logger.error('conversation', 'Fehler bei Firmenrecherche', error)
      return `**Firmenrecherche - Technischer Fehler**

Es ist ein Fehler bei der Recherche aufgetreten. Bitte versuchen Sie es später erneut oder kontaktieren Sie den Support.`
    }
  }

  private async handleCRMEnrichment(
    message: string,
    context?: ConversationContext
  ): Promise<string> {
    // TODO: Implementiere CRM-Enrichment Handling
    return 'Ich bereite die Daten für den CRM-Import vor. Diese Funktion wird in Kürze vollständig verfügbar sein.'
  }

  private async handleGeneralMessage(
    message: string,
    context?: ConversationContext,
    suggestions?: any[]
  ): Promise<string> {
    try {
      const aiResponse = await this.aiService.generateResponse(message, context, suggestions)
      return aiResponse.content
    } catch (error: any) {
      logger.error('conversation', 'Fehler bei AI-Generierung', error)
      // Fallback auf einfache Antwort
      return `Vielen Dank für Ihre Nachricht. Ich bin Elli, Ihr Assistent für M&A Datenrecherche. 

Ich kann Ihnen helfen bei:
- Strategischer Investorensuche
- Firmenrecherche und Zielunternehmen-Analyse
- Due Diligence und Marktanalysen
- CRM-Datenanreicherung

Wie kann ich Ihnen konkret helfen?`
    }
  }

  private extractInvestorCriteria(message: string): any {
    // Verbesserte Extraktion mit erweiterten Patterns
    const criteria: any = {}

    // Extrahiere Zielunternehmen (verschiedene Patterns)
    const companyPatterns = [
      /für\s+(?:ein|eine|das|der|die)?\s*([A-ZÄÖÜ][a-zA-ZÄÖÜäöü\s&\.-]+?)(?:\s+(?:mit|im|in|für)|$|\.|,)/i,
      /zielunternehmen[:\s]+([A-ZÄÖÜ][a-zA-ZÄÖÜäöü\s&\.-]+?)(?:\s|$|\.|,)/i,
      /(?:für|für ein|für eine)\s+([A-ZÄÖÜ][a-zA-ZÄÖÜäöü\s&\.-]+?)\s+(?:mit|im|in)/i,
    ]
    
    for (const pattern of companyPatterns) {
      const match = message.match(pattern)
      if (match && match[1] && match[1].trim().length > 2) {
        criteria.targetCompany = match[1].trim()
        break
      }
    }

    // Extrahiere Branchen (erweitert)
    const industryPatterns = [
      /(?:im\s+bereich|branche|industrie)[:\s]+([a-zäöü\s]+?)(?:\s+(?:mit|und|oder)|$|\.|,)/i,
      /(?:fintech|saas|healthcare|software|manufacturing|e-commerce)/i,
    ]
    
    const industries: string[] = []
    for (const pattern of industryPatterns) {
      const match = message.match(pattern)
      if (match && match[1]) {
        industries.push(match[1].trim())
      }
    }
    
    // Spezielle Branchen-Keywords
    if (message.match(/fintech|fin-tech/i)) industries.push('FinTech')
    if (message.match(/saas|software-as-a-service/i)) industries.push('SaaS')
    if (message.match(/healthcare|gesundheitswesen/i)) industries.push('Healthcare')
    if (message.match(/softwareentwicklung|software development/i)) industries.push('Softwareentwicklung')
    
    if (industries.length > 0) {
      criteria.industries = [...new Set(industries)]
    }

    // Extrahiere Investitionsgröße
    const sizePatterns = [
      /(?:umsatz|revenue|investition)[:\s]+(\d+)\s*-\s*(\d+)\s*(?:mio|millionen|million)/i,
      /(\d+)\s*-\s*(\d+)\s*(?:mio|millionen|million)\s*(?:eur|euro)/i,
    ]
    
    for (const pattern of sizePatterns) {
      const match = message.match(pattern)
      if (match && match[1] && match[2]) {
        criteria.investmentSize = {
          min: parseInt(match[1]) * 1000000,
          max: parseInt(match[2]) * 1000000,
        }
        break
      }
    }

    // Extrahiere Regionen
    const regionPatterns = [
      /(?:in|aus|standort|region)[:\s]+(Deutschland|Österreich|Schweiz|DACH|Europa|EU)/i,
    ]
    
    const regions: string[] = []
    for (const pattern of regionPatterns) {
      const match = message.match(pattern)
      if (match && match[1]) {
        regions.push(match[1])
      }
    }
    
    if (regions.length > 0) {
      criteria.regions = regions
    }

    return criteria
  }

  private extractCompanyCriteria(message: string): any {
    // TODO: Verbesserte Extraktion mit NLP
    const criteria: any = {
      query: message,
    }

    // Extrahiere Branche
    const industryMatch = message.match(/(?:im\s+bereich|branche|industrie)[:\s]+([a-zäöü\s]+?)(?:\s|mit|fokus|,|$)/i)
    if (industryMatch) {
      criteria.industry = industryMatch[1].trim()
    }

    // Extrahiere Fokus/Keywords
    const focusMatch = message.match(/(?:mit\s+fokus|fokus\s+auf)[:\s]+([a-zäöü\s,\-]+?)(?:\s|$|\.|,)/i)
    if (focusMatch) {
      criteria.keywords = focusMatch[1].split(',').map((k: string) => k.trim())
    }

    // Extrahiere Standort
    const locationMatch = message.match(/(?:in|aus|standort)[:\s]+([A-Z][a-zäöü\s]+?)(?:\s|mit|fokus|,|$)/i)
    if (locationMatch) {
      criteria.location = locationMatch[1].trim()
    }

    return criteria
  }

  private formatInvestorResults(investors: any[]): string {
    let response = `**Investorensuche - Ergebnisse**\n\n`
    response += `Ich habe ${investors.length} strategische Investoren identifiziert, die Ihren Kriterien entsprechen:\n\n`

    investors.slice(0, 10).forEach((investor, index) => {
      response += `**${index + 1}. ${investor.name}**\n`
      response += `   Typ: ${investor.type === 'strategic' ? 'Strategischer Investor' : investor.type === 'financial' ? 'Finanzinvestor' : 'Corporate Investor'}\n`
      
      if (investor.industries?.length) {
        response += `   Branchenfokus: ${investor.industries.join(', ')}\n`
      }
      if (investor.regions?.length) {
        response += `   Geografische Präferenz: ${investor.regions.join(', ')}\n`
      }
      if (investor.investmentSize) {
        response += `   Investitionsgröße: ${investor.investmentSize.min / 1000000}-${investor.investmentSize.max / 1000000} Mio. EUR\n`
      }
      if (investor.confidence !== undefined) {
        response += `   Relevanz: ${Math.round(investor.confidence * 100)}%\n`
      }
      response += '\n'
    })

    if (investors.length > 10) {
      response += `\n*Weitere ${investors.length - 10} Investoren gefunden.*\n\n`
    }

    response += `**Nächste Schritte:**\n`
    response += `- Detaillierte Analyse einzelner Investoren\n`
    response += `- Portfolio-Analyse und Synergie-Potenziale\n`
    response += `- Kontaktaufnahme und Pitch-Vorbereitung\n`

    return response
  }

  private formatCompanyResults(companies: any[]): string {
    let response = `**Firmenrecherche - Ergebnisse**\n\n`
    response += `Ich habe ${companies.length} Zielunternehmen identifiziert, die Ihren Suchkriterien entsprechen:\n\n`

    companies.slice(0, 10).forEach((company, index) => {
      response += `**${index + 1}. ${company.name}**\n`
      if (company.industry) {
        response += `   Branche: ${company.industry}\n`
      }
      if (company.location) {
        response += `   Standort: ${company.location}\n`
      }
      if (company.website) {
        response += `   Website: ${company.website}\n`
      }
      if (company.employees) {
        response += `   Mitarbeiter: ${company.employees.toLocaleString('de-DE')}\n`
      }
      if (company.revenue) {
        response += `   Umsatz: ${(company.revenue / 1000000).toFixed(1)} Mio. EUR\n`
      }
      if (company.description) {
        const desc = company.description.length > 150 
          ? company.description.substring(0, 150) + '...'
          : company.description
        response += `   Beschreibung: ${desc}\n`
      }
      if (company.confidence !== undefined) {
        response += `   Relevanz: ${Math.round(company.confidence * 100)}%\n`
      }
      response += '\n'
    })

    if (companies.length > 10) {
      response += `\n*Weitere ${companies.length - 10} Unternehmen gefunden.*\n\n`
    }

    response += `**Nächste Schritte:**\n`
    response += `- Detaillierte Due Diligence für ausgewählte Unternehmen\n`
    response += `- Finanzanalyse und Bewertung\n`
    response += `- Kontaktaufnahme und Terminvereinbarung\n`

    return response
  }

  private calculateIntentConfidence(message: string, intent: IntentType): number {
    // Einfache Confidence-Berechnung
    if (intent === 'general') return 0.5
    return 0.8
  }

  private generateMessageId(): string {
    return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }
}

