import axios from 'axios'
import { getGoogleSearchConfig } from '../config/secrets.js'

export interface CompanySearchResult {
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
}

export interface ContactSearchResult {
  name: string
  email?: string
  phone?: string
  title?: string
  company?: string
  linkedin?: string
  sources: string[]
  confidence: number
}

export interface SearchCriteria {
  industry?: string
  location?: string
  size?: { min?: number; max?: number }
  keywords?: string[]
  excludeKeywords?: string[]
}

class WebCrawlerService {
  private readonly userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'

  /**
   * Recherchiert Firmen basierend auf Suchkriterien
   */
  async researchCompanies(
    query: string,
    criteria?: SearchCriteria
  ): Promise<CompanySearchResult[]> {
    const results: CompanySearchResult[] = []

    try {
      // 1. Suche über Google (vereinfacht - für Produktion sollte man Google Custom Search API verwenden)
      const googleResults = await this.searchGoogle(query, criteria)
      results.push(...googleResults)

      // 2. Suche in öffentlichen Unternehmensregistern
      const registerResults = await this.searchCompanyRegisters(query, criteria)
      results.push(...registerResults)

      // 3. Validiere und bereinige Daten
      const cleanedResults = await this.validateAndCleanData(results)

      // 4. Entferne Duplikate
      return this.removeDuplicates(cleanedResults)
    } catch (error) {
      console.error('Fehler bei Firmenrecherche:', error)
      return []
    }
  }

  /**
   * Findet Kontakte für eine bestimmte Firma
   */
  async findContactsForCompany(
    companyName: string,
    filters?: {
      titles?: string[]
      departments?: string[]
    }
  ): Promise<ContactSearchResult[]> {
    const contacts: ContactSearchResult[] = []

    try {
      // 1. Suche auf Firmenwebsite
      const websiteContacts = await this.scrapeCompanyWebsite(companyName)
      contacts.push(...websiteContacts)

      // 2. Suche in LinkedIn (vereinfacht - für Produktion LinkedIn API verwenden)
      // TODO: LinkedIn Integration

      // 3. Suche in Branchenverzeichnissen
      const directoryContacts = await this.searchDirectories(companyName, filters)
      contacts.push(...directoryContacts)

      return this.removeDuplicateContacts(contacts)
    } catch (error) {
      console.error('Fehler bei Kontaktrecherche:', error)
      return []
    }
  }

  /**
   * Recherchiert Informationen über ein spezifisches Unternehmen
   */
  async getCompanyDetails(companyName: string): Promise<CompanySearchResult | null> {
    try {
      // Kombiniere Daten aus verschiedenen Quellen
      const [websiteData, registerData] = await Promise.all([
        this.scrapeCompanyWebsite(companyName),
        this.searchCompanyRegisters(companyName),
      ])

      // Merge Daten
      return this.mergeCompanyData(websiteData, registerData)
    } catch (error) {
      console.error('Fehler bei Firmendetails:', error)
      return null
    }
  }

  /**
   * Google Custom Search API
   */
  private async searchGoogle(
    query: string,
    criteria?: SearchCriteria
  ): Promise<CompanySearchResult[]> {
    try {
      const config = await getGoogleSearchConfig()
      
      // Wenn keine API-Konfiguration vorhanden, verwende Demo-Daten
      if (!config.apiKey || !config.searchEngineId) {
        console.log('⚠️  Google Custom Search API nicht konfiguriert. Verwende Demo-Daten.')
        return this.getDemoCompanies(query, criteria)
      }

      // Baue Suchquery mit Kriterien
      let searchQuery = this.buildSearchQuery(query, criteria)
      
      // Google Custom Search API Endpoint
      const apiUrl = 'https://www.googleapis.com/customsearch/v1'
      
      const response = await axios.get(apiUrl, {
        params: {
          key: config.apiKey,
          cx: config.searchEngineId,
          q: searchQuery,
          num: 10, // Max 10 Ergebnisse pro Anfrage
          safe: 'active',
        },
        headers: {
          'User-Agent': this.userAgent,
        },
      })

      // Parse Google Search Results
      const companies: CompanySearchResult[] = []
      
      if (response.data.items && Array.isArray(response.data.items)) {
        for (const item of response.data.items) {
          // Extrahiere Firmenname aus Titel oder URL
          const companyName = this.extractCompanyName(item.title, item.link)
          const website = this.normalizeUrl(item.link)
          
          // Prüfe ob es eine Firmen-Website ist (nicht Wikipedia, News, etc.)
          if (this.isCompanyWebsite(website)) {
            companies.push({
              name: companyName,
              website: website,
              industry: criteria?.industry || this.extractIndustryFromSnippet(item.snippet),
              location: criteria?.location || this.extractLocationFromSnippet(item.snippet),
              description: item.snippet || '',
              confidence: this.calculateConfidenceFromGoogleResult(item, criteria),
              sources: ['Google Custom Search'],
            })
          }
        }
      }

      // Wenn keine Ergebnisse, versuche Demo-Daten als Fallback
      if (companies.length === 0) {
        console.log('Keine Google-Ergebnisse gefunden. Verwende Demo-Daten als Fallback.')
        return this.getDemoCompanies(query, criteria)
      }

      return companies
    } catch (error: any) {
      console.error('Fehler bei Google Custom Search:', error.response?.data || error.message)
      // Fallback auf Demo-Daten bei Fehler
      console.log('Verwende Demo-Daten als Fallback.')
      return this.getDemoCompanies(query, criteria)
    }
  }

  /**
   * Baut Suchquery mit Kriterien
   */
  private buildSearchQuery(query: string, criteria?: SearchCriteria): string {
    let searchQuery = query
    
    // Füge Branche hinzu
    if (criteria?.industry) {
      searchQuery += ` ${criteria.industry}`
    }
    
    // Füge Keywords hinzu
    if (criteria?.keywords && criteria.keywords.length > 0) {
      searchQuery += ` ${criteria.keywords.join(' ')}`
    }
    
    // Füge Standort hinzu
    if (criteria?.location) {
      searchQuery += ` ${criteria.location}`
    }
    
    // Füge "Unternehmen" oder "Firma" hinzu für bessere Ergebnisse
    if (!searchQuery.toLowerCase().includes('unternehmen') && 
        !searchQuery.toLowerCase().includes('firma') &&
        !searchQuery.toLowerCase().includes('company')) {
      searchQuery += ' Unternehmen'
    }
    
    // Exclude Keywords
    if (criteria?.excludeKeywords && criteria.excludeKeywords.length > 0) {
      criteria.excludeKeywords.forEach(kw => {
        searchQuery += ` -${kw}`
      })
    }
    
    return searchQuery.trim()
  }

  /**
   * Extrahiert Firmenname aus Titel oder URL
   */
  private extractCompanyName(title: string, url: string): string {
    // Versuche aus Titel zu extrahieren
    let name = title
    
    // Entferne häufige Suffixe
    name = name.replace(/\s*-\s*(Homepage|Website|Offizielle Website|Startseite).*$/i, '')
    name = name.replace(/\s*\|\s*.*$/i, '')
    name = name.replace(/\s*:\s*.*$/i, '')
    
    // Wenn Titel zu lang oder unklar, versuche aus URL
    if (name.length > 50 || name.split(' ').length > 5) {
      const urlMatch = url.match(/https?:\/\/(?:www\.)?([^\/]+)/)
      if (urlMatch && urlMatch[1]) {
        name = urlMatch[1]
          .replace(/\.(de|com|net|org|io|co|eu)$/i, '')
          .replace(/[-_]/g, ' ')
          .split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ')
      }
    }
    
    return name.trim() || 'Unbekanntes Unternehmen'
  }

  /**
   * Prüft ob URL eine Firmen-Website ist
   */
  private isCompanyWebsite(url: string): boolean {
    const excludePatterns = [
      /wikipedia/i,
      /linkedin\.com/i,
      /facebook\.com/i,
      /twitter\.com/i,
      /youtube\.com/i,
      /news/i,
      /blog/i,
      /forum/i,
      /reddit/i,
    ]
    
    return !excludePatterns.some(pattern => pattern.test(url))
  }

  /**
   * Extrahiert Branche aus Snippet
   */
  private extractIndustryFromSnippet(snippet: string): string | undefined {
    const industryKeywords: Record<string, string> = {
      'software': 'Softwareentwicklung',
      'it': 'IT',
      'fintech': 'Fintech',
      'healthcare': 'Gesundheitswesen',
      'manufacturing': 'Produktion',
      'retail': 'Einzelhandel',
      'consulting': 'Beratung',
    }
    
    const lowerSnippet = snippet.toLowerCase()
    for (const [keyword, industry] of Object.entries(industryKeywords)) {
      if (lowerSnippet.includes(keyword)) {
        return industry
      }
    }
    
    return undefined
  }

  /**
   * Extrahiert Standort aus Snippet
   */
  private extractLocationFromSnippet(snippet: string): string | undefined {
    const germanCities = ['München', 'Berlin', 'Hamburg', 'Frankfurt', 'Stuttgart', 'Düsseldorf', 'Köln', 'Dresden']
    
    for (const city of germanCities) {
      if (snippet.includes(city)) {
        return city
      }
    }
    
    return undefined
  }

  /**
   * Berechnet Confidence basierend auf Google-Ergebnis
   */
  private calculateConfidenceFromGoogleResult(item: any, criteria?: SearchCriteria): number {
    let confidence = 0.7 // Base confidence
    
    // Höhere Confidence wenn Titel relevant ist
    if (item.title && criteria) {
      const titleLower = item.title.toLowerCase()
      if (criteria.industry && titleLower.includes(criteria.industry.toLowerCase())) {
        confidence += 0.1
      }
      if (criteria.keywords) {
        const matchingKeywords = criteria.keywords.filter(kw => 
          titleLower.includes(kw.toLowerCase())
        )
        confidence += matchingKeywords.length * 0.05
      }
    }
    
    // Höhere Confidence wenn Snippet relevant ist
    if (item.snippet && criteria) {
      const snippetLower = item.snippet.toLowerCase()
      if (criteria.industry && snippetLower.includes(criteria.industry.toLowerCase())) {
        confidence += 0.1
      }
    }
    
    return Math.min(confidence, 1.0)
  }

  /**
   * Demo-Daten als Fallback
   */
  private getDemoCompanies(query: string, criteria?: SearchCriteria): CompanySearchResult[] {
    const demoCompanies: CompanySearchResult[] = []
    const queryLower = query.toLowerCase()
    const industry = criteria?.industry?.toLowerCase() || ''
    const keywords = criteria?.keywords || []
    
    // Beispiel-Firmen für Softwareentwicklung / AI-Compliance
    if (queryLower.includes('software') || queryLower.includes('ai') || queryLower.includes('compliance') || 
        industry.includes('software') || keywords.some(k => k.toLowerCase().includes('ai'))) {
      demoCompanies.push({
        name: 'AI Compliance Solutions GmbH',
        website: 'https://aicompliance-solutions.de',
        industry: 'Softwareentwicklung',
        location: 'München',
        description: 'Spezialisiert auf AI-Compliance und Governance-Lösungen für Unternehmen. Bietet Software für die Einhaltung von KI-Regulierungen.',
        employees: 45,
        confidence: 0.95,
        sources: ['Demo-Datenbank'],
      })
      
      demoCompanies.push({
        name: 'TechReg Software AG',
        website: 'https://techreg-software.com',
        industry: 'Softwareentwicklung',
        location: 'Berlin',
        description: 'Entwicklung von Compliance-Software für AI-Anwendungen. Fokus auf EU AI Act Konformität.',
        employees: 120,
        confidence: 0.90,
        sources: ['Demo-Datenbank'],
      })
      
      demoCompanies.push({
        name: 'ComplianceAI Systems',
        website: 'https://complianceai-systems.io',
        industry: 'Softwareentwicklung',
        location: 'Hamburg',
        description: 'Software-Lösungen für AI-Compliance und Risikomanagement. Spezialisiert auf RegTech für KI-Anwendungen.',
        employees: 78,
        confidence: 0.88,
        sources: ['Demo-Datenbank'],
      })
      
      demoCompanies.push({
        name: 'DataGuard AI Compliance',
        website: 'https://dataguard-ai.com',
        industry: 'Softwareentwicklung',
        location: 'Frankfurt',
        description: 'Plattform für AI-Compliance und Governance. Automatisierte Prüfung von KI-Systemen auf Compliance.',
        employees: 95,
        confidence: 0.92,
        sources: ['Demo-Datenbank'],
      })
      
      demoCompanies.push({
        name: 'RegTech Innovations',
        website: 'https://regtech-innovations.de',
        industry: 'Softwareentwicklung',
        location: 'Stuttgart',
        description: 'Software für AI-Regulierung und Compliance. Entwicklung von Tools für die Einhaltung von KI-Standards.',
        employees: 62,
        confidence: 0.85,
        sources: ['Demo-Datenbank'],
      })
    } else {
      // Generische Demo-Daten
      demoCompanies.push({
        name: `${query} Solutions GmbH`,
        website: `https://${query.toLowerCase().replace(/\s+/g, '-')}-solutions.de`,
        industry: criteria?.industry || 'Technologie',
        location: criteria?.location || 'Deutschland',
        description: `Unternehmen im Bereich ${query}. Spezialisiert auf innovative Lösungen.`,
        employees: 50,
        confidence: 0.70,
        sources: ['Demo-Datenbank'],
      })
    }
    
    return demoCompanies
  }

  /**
   * Suche in Unternehmensregistern
   */
  private async searchCompanyRegisters(
    query: string,
    criteria?: SearchCriteria
  ): Promise<CompanySearchResult[]> {
    // TODO: Implementiere Suche in:
    // - Handelsregister
    // - Unternehmensregister
    // - Öffentliche Datenbanken
    
    // Für Demo: Leeres Array (Daten kommen von Google-Suche)
    return []
  }

  /**
   * Scraped Firmenwebsite
   */
  private async scrapeCompanyWebsite(companyName: string): Promise<CompanySearchResult[]> {
    try {
      // TODO: Finde Website-URL (z.B. über Google)
      // Dann scrape die Website mit cheerio
      // Beispiel:
      // const response = await axios.get(websiteUrl, { headers: { 'User-Agent': this.userAgent } })
      // const $ = cheerio.load(response.data)
      // Extrahiere Firmeninformationen
      return []
    } catch (error) {
      console.error('Fehler beim Scrapen der Website:', error)
      return []
    }
  }

  /**
   * Suche in Branchenverzeichnissen
   */
  private async searchDirectories(
    companyName: string,
    filters?: { titles?: string[]; departments?: string[] }
  ): Promise<ContactSearchResult[]> {
    // TODO: Implementiere Suche in:
    // - Branchenverzeichnissen
    // - Öffentlichen Kontaktdatenbanken
    return []
  }

  /**
   * Validiert und bereinigt recherchierte Daten
   */
  private async validateAndCleanData(
    data: CompanySearchResult[]
  ): Promise<CompanySearchResult[]> {
    return data
      .filter((item) => {
        // Validiere Mindestanforderungen
        return item.name && item.name.length > 0
      })
      .map((item) => {
        // Bereinige Daten
        return {
          ...item,
          name: this.cleanString(item.name),
          website: item.website ? this.normalizeUrl(item.website) : undefined,
          confidence: this.calculateConfidence(item),
        }
      })
  }

  /**
   * Entfernt Duplikate aus Firmenergebnissen
   */
  private removeDuplicates(results: CompanySearchResult[]): CompanySearchResult[] {
    const seen = new Set<string>()
    const unique: CompanySearchResult[] = []

    for (const result of results) {
      const key = result.name.toLowerCase().trim()
      if (!seen.has(key)) {
        seen.add(key)
        unique.push(result)
      }
    }

    return unique
  }

  /**
   * Entfernt Duplikate aus Kontaktergebnissen
   */
  private removeDuplicateContacts(contacts: ContactSearchResult[]): ContactSearchResult[] {
    const seen = new Set<string>()
    const unique: ContactSearchResult[] = []

    for (const contact of contacts) {
      const key = contact.email
        ? contact.email.toLowerCase()
        : `${contact.name}-${contact.company}`.toLowerCase()
      if (!seen.has(key)) {
        seen.add(key)
        unique.push(contact)
      }
    }

    return unique
  }

  /**
   * Kombiniert Daten aus verschiedenen Quellen
   */
  private mergeCompanyData(
    websiteData: any[],
    registerData: CompanySearchResult[]
  ): CompanySearchResult | null {
    if (registerData.length === 0) return null

    const merged = { ...registerData[0] }
    
    // Merge zusätzliche Daten aus Website
    if (websiteData.length > 0) {
      // TODO: Intelligentes Merging
    }

    return merged as CompanySearchResult
  }

  /**
   * Berechnet Confidence-Score
   */
  private calculateConfidence(item: CompanySearchResult): number {
    let score = 0.5 // Base score

    if (item.website) score += 0.2
    if (item.description) score += 0.1
    if (item.contacts && item.contacts.length > 0) score += 0.1
    if (item.sources.length > 1) score += 0.1

    return Math.min(score, 1.0)
  }

  /**
   * Bereinigt Strings
   */
  private cleanString(str: string): string {
    return str
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^\w\s-]/g, '')
  }

  /**
   * Normalisiert URLs
   */
  private normalizeUrl(url: string): string {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return `https://${url}`
    }
    return url
  }
}

export const webCrawlerService = new WebCrawlerService()

