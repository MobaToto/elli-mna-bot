/**
 * Prompt Learning Service
 * 
 * Dieser Service verwaltet erlernte und vorgegebene Prompt-Vorschläge
 * und ermöglicht es Elli, kontinuierlich zu lernen.
 */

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

export interface LearnedPrompt extends PromptSuggestion {
  source: 'user' | 'system' | 'learned'
  context?: Record<string, any>
}

class PromptLearningService {
  private suggestions: LearnedPrompt[] = []
  private storageKey = 'elli-prompt-suggestions'

  constructor() {
    this.loadFromStorage()
    this.initializeDefaultPrompts()
  }

  /**
   * Initialisiert vorgegebene Prompt-Vorschläge
   */
  private initializeDefaultPrompts(): void {
    const defaultPrompts: Omit<LearnedPrompt, 'id' | 'createdAt' | 'usageCount' | 'successRate'>[] = [
      {
        title: 'Investoren finden',
        description: 'Suche strategische Investoren für Zielunternehmen im CRM',
        prompt: 'Suche strategische Investoren für {targetCompany} basierend auf unseren CRM-Daten. Berücksichtige dabei die Branche, Größe und geografische Präferenzen.',
        category: 'M&A Recherche',
        tags: ['investoren', 'crm', 'strategisch'],
        source: 'system',
      },
      {
        title: 'Firmen recherchieren',
        description: 'Recherchiere Firmen und Kontakte im Web',
        prompt: 'Recherchiere Firmen im Bereich {industry} mit Fokus auf {criteria}. Berücksichtige Größe, Standort und Relevanz für M&A Transaktionen.',
        category: 'Web Recherche',
        tags: ['firmen', 'recherche', 'web'],
        source: 'system',
      },
      {
        title: 'CRM anreichern',
        description: 'Neue Kontakte und Firmen ins CRM importieren',
        prompt: 'Analysiere die recherchierten Daten für {companyName} und bereite den CRM-Import vor. Validiere die Datenqualität und entferne Duplikate.',
        category: 'CRM Integration',
        tags: ['crm', 'import', 'daten'],
        source: 'system',
      },
    ]

    // Füge nur hinzu, wenn noch nicht vorhanden
    defaultPrompts.forEach((prompt) => {
      if (!this.suggestions.some((s) => s.prompt === prompt.prompt)) {
        this.suggestions.push({
          ...prompt,
          id: this.generateId(),
          createdAt: new Date(),
          usageCount: 0,
          successRate: 0,
        })
      }
    })

    this.saveToStorage()
  }

  /**
   * Ruft alle Prompt-Vorschläge ab
   */
  getSuggestions(category?: string): LearnedPrompt[] {
    if (category) {
      return this.suggestions.filter((s) => s.category === category)
    }
    return [...this.suggestions].sort((a, b) => {
      // Sortiere nach Erfolgsrate und Nutzung
      const scoreA = a.successRate * 0.7 + Math.min(a.usageCount / 100, 1) * 0.3
      const scoreB = b.successRate * 0.7 + Math.min(b.usageCount / 100, 1) * 0.3
      return scoreB - scoreA
    })
  }

  /**
   * Fügt einen neuen erlernten Prompt hinzu
   */
  addLearnedPrompt(prompt: Omit<LearnedPrompt, 'id' | 'createdAt' | 'usageCount' | 'successRate'>): string {
    const newPrompt: LearnedPrompt = {
      ...prompt,
      id: this.generateId(),
      createdAt: new Date(),
      usageCount: 0,
      successRate: 0,
      source: 'learned',
    }

    this.suggestions.push(newPrompt)
    this.saveToStorage()
    return newPrompt.id
  }

  /**
   * Aktualisiert die Nutzungsstatistik eines Prompts
   */
  recordUsage(promptId: string, success: boolean): void {
    const prompt = this.suggestions.find((s) => s.id === promptId)
    if (prompt) {
      prompt.usageCount++
      prompt.lastUsed = new Date()
      
      // Berechne Erfolgsrate (gleitender Durchschnitt)
      const successValue = success ? 1 : 0
      prompt.successRate = (prompt.successRate * (prompt.usageCount - 1) + successValue) / prompt.usageCount
      
      this.saveToStorage()
    }
  }

  /**
   * Sucht ähnliche Prompts basierend auf Tags oder Text
   */
  findSimilarPrompts(query: string, limit: number = 5): LearnedPrompt[] {
    const lowerQuery = query.toLowerCase()
    
    return this.suggestions
      .map((prompt) => {
        const relevance =
          (prompt.title.toLowerCase().includes(lowerQuery) ? 3 : 0) +
          (prompt.description.toLowerCase().includes(lowerQuery) ? 2 : 0) +
          prompt.tags.filter((tag) => tag.toLowerCase().includes(lowerQuery)).length +
          (prompt.prompt.toLowerCase().includes(lowerQuery) ? 1 : 0)
        
        return { prompt, relevance }
      })
      .filter((item) => item.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, limit)
      .map((item) => item.prompt)
  }

  /**
   * Speichert Prompts im LocalStorage
   */
  private saveToStorage(): void {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.suggestions))
    } catch (error) {
      console.error('Fehler beim Speichern der Prompts:', error)
    }
  }

  /**
   * Lädt Prompts aus dem LocalStorage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(this.storageKey)
      if (stored) {
        const parsed = JSON.parse(stored)
        this.suggestions = parsed.map((p: any) => ({
          ...p,
          createdAt: new Date(p.createdAt),
          lastUsed: p.lastUsed ? new Date(p.lastUsed) : undefined,
        }))
      }
    } catch (error) {
      console.error('Fehler beim Laden der Prompts:', error)
    }
  }

  private generateId(): string {
    return `prompt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }
}

export const promptLearningService = new PromptLearningService()

