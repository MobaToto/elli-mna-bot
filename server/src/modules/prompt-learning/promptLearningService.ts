/**
 * Prompt Learning Service Module
 * 
 * Verantwortlich für:
 * - Prompt-Vorschläge Management
 * - Learning aus Nutzerinteraktionen
 * - Prompt-Kategorisierung
 * - Success-Rate Tracking
 */

import type { IPromptLearningService } from '../../core/interfaces.js'
import type { PromptSuggestion } from '../../core/types.js'
import { logger } from '../../core/logger.js'
import { PromptLearningError } from '../../core/errors.js'
import fs from 'fs'
import path from 'path'
import os from 'os'

interface LearnedPrompt extends PromptSuggestion {
  source: 'user' | 'system' | 'learned'
  context?: Record<string, any>
}

export class PromptLearningService implements IPromptLearningService {
  private suggestions: LearnedPrompt[] = []
  private storagePath: string

  constructor() {
    // Speichere in server/data/ für Backend
    // process.cwd() könnte im server-Verzeichnis sein, daher prüfen wir beide Möglichkeiten
    const possiblePaths = [
      path.join(process.cwd(), 'data', 'prompt-suggestions.json'),
      path.join(process.cwd(), 'server', 'data', 'prompt-suggestions.json'),
    ]
    
    // Verwende den ersten existierenden Pfad oder den ersten als Standard
    this.storagePath = possiblePaths[0]
    
    try {
      this.ensureDataDirectory()
      this.loadFromStorage()
      this.initializeDefaultPrompts()
    } catch (error: any) {
      logger.warn('prompt-learning', 'Fehler beim Initialisieren, verwende leere Liste', error)
      this.suggestions = []
    }
  }

  async getSuggestions(category?: string): Promise<PromptSuggestion[]> {
    try {
      let suggestions = [...this.suggestions]

      if (category) {
        suggestions = suggestions.filter((s) => s.category === category)
      }

      // Sortiere nach Erfolgsrate und Nutzung
      suggestions.sort((a, b) => {
        const scoreA = a.successRate * 0.7 + Math.min(a.usageCount / 100, 1) * 0.3
        const scoreB = b.successRate * 0.7 + Math.min(b.usageCount / 100, 1) * 0.3
        return scoreB - scoreA
      })

      logger.debug('prompt-learning', 'Prompt-Vorschläge abgerufen', {
        category,
        count: suggestions.length,
      })

      return suggestions
    } catch (error: any) {
      logger.error('prompt-learning', 'Fehler beim Abrufen von Prompt-Vorschlägen', error)
      throw new PromptLearningError('Fehler beim Abrufen von Prompt-Vorschlägen', {
        originalError: error.message,
      })
    }
  }

  async addPrompt(
    prompt: Omit<PromptSuggestion, 'id' | 'createdAt' | 'usageCount' | 'successRate'>
  ): Promise<string> {
    try {
      const newPrompt: LearnedPrompt = {
        ...prompt,
        id: this.generateId(),
        createdAt: new Date(),
        usageCount: 0,
        successRate: 0,
        source: 'learned',
      }

      this.suggestions.push(newPrompt)
      await this.saveToStorage()

      logger.info('prompt-learning', 'Neuer Prompt hinzugefügt', {
        promptId: newPrompt.id,
        title: newPrompt.title,
      })

      return newPrompt.id
    } catch (error: any) {
      logger.error('prompt-learning', 'Fehler beim Hinzufügen von Prompt', error)
      throw new PromptLearningError('Fehler beim Hinzufügen von Prompt', {
        originalError: error.message,
      })
    }
  }

  async recordUsage(promptId: string, success: boolean): Promise<void> {
    try {
      const prompt = this.suggestions.find((s) => s.id === promptId)
      if (!prompt) {
        logger.warn('prompt-learning', 'Prompt nicht gefunden', { promptId })
        return
      }

      prompt.usageCount++
      prompt.lastUsed = new Date()

      // Berechne Erfolgsrate (gleitender Durchschnitt)
      const successValue = success ? 1 : 0
      prompt.successRate =
        (prompt.successRate * (prompt.usageCount - 1) + successValue) /
        prompt.usageCount

      await this.saveToStorage()

      logger.debug('prompt-learning', 'Prompt-Nutzung aufgezeichnet', {
        promptId,
        success,
        newSuccessRate: prompt.successRate,
      })
    } catch (error: any) {
      logger.error('prompt-learning', 'Fehler beim Aufzeichnen der Nutzung', error)
      // Nicht werfen - nicht kritisch
    }
  }

  async findSimilarPrompts(
    query: string,
    limit: number = 5
  ): Promise<PromptSuggestion[]> {
    try {
      const lowerQuery = query.toLowerCase()

      const scored = this.suggestions
        .map((prompt) => {
          const relevance =
            (prompt.title.toLowerCase().includes(lowerQuery) ? 3 : 0) +
            (prompt.description?.toLowerCase().includes(lowerQuery) ? 2 : 0) +
            prompt.tags.filter((tag) =>
              tag.toLowerCase().includes(lowerQuery)
            ).length +
            (prompt.prompt.toLowerCase().includes(lowerQuery) ? 1 : 0)

          return { prompt, relevance }
        })
        .filter((item) => item.relevance > 0)
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, limit)
        .map((item) => item.prompt)

      logger.debug('prompt-learning', 'Ähnliche Prompts gefunden', {
        query,
        count: scored.length,
      })

      return scored
    } catch (error: any) {
      logger.error('prompt-learning', 'Fehler bei Prompt-Suche', error)
      return []
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private initializeDefaultPrompts(): void {
    const defaultPrompts: Omit<
      LearnedPrompt,
      'id' | 'createdAt' | 'usageCount' | 'successRate'
    >[] = [
      {
        title: 'Investoren finden',
        description: 'Suche strategische Investoren für Zielunternehmen im CRM',
        prompt:
          'Suche strategische Investoren für {targetCompany} basierend auf unseren CRM-Daten. Berücksichtige dabei die Branche, Größe und geografische Präferenzen.',
        category: 'M&A Recherche',
        tags: ['investoren', 'crm', 'strategisch'],
        source: 'system',
      },
      {
        title: 'Firmen recherchieren',
        description: 'Recherchiere Firmen und Kontakte im Web',
        prompt:
          'Recherchiere Firmen im Bereich {industry} mit Fokus auf {criteria}. Berücksichtige Größe, Standort und Relevanz für M&A Transaktionen.',
        category: 'Web Recherche',
        tags: ['firmen', 'recherche', 'web'],
        source: 'system',
      },
      {
        title: 'CRM anreichern',
        description: 'Neue Kontakte und Firmen ins CRM importieren',
        prompt:
          'Analysiere die recherchierten Daten für {companyName} und bereite den CRM-Import vor. Validiere die Datenqualität und entferne Duplikate.',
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

    this.saveToStorage().catch((error) => {
      logger.error('prompt-learning', 'Fehler beim Speichern der Default-Prompts', error)
    })
  }

  private ensureDataDirectory(): void {
    try {
      const dataDir = path.dirname(this.storagePath)
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true })
      }
    } catch (error: any) {
      logger.warn('prompt-learning', 'Fehler beim Erstellen des Data-Verzeichnisses', error)
      // Fallback: Verwende temporären Pfad
      this.storagePath = path.join(os.tmpdir(), 'elli-prompt-suggestions.json')
    }
  }

  private loadFromStorage(): void {
    try {
      if (fs.existsSync(this.storagePath)) {
        const data = fs.readFileSync(this.storagePath, 'utf-8')
        const parsed = JSON.parse(data)
        this.suggestions = parsed.map((p: any) => ({
          ...p,
          createdAt: new Date(p.createdAt),
          lastUsed: p.lastUsed ? new Date(p.lastUsed) : undefined,
        }))
        logger.debug('prompt-learning', 'Prompts aus Storage geladen', {
          count: this.suggestions.length,
        })
      }
    } catch (error: any) {
      logger.warn('prompt-learning', 'Fehler beim Laden aus Storage', error)
      this.suggestions = []
    }
  }

  private async saveToStorage(): Promise<void> {
    try {
      this.ensureDataDirectory()
      fs.writeFileSync(
        this.storagePath,
        JSON.stringify(this.suggestions, null, 2),
        'utf-8'
      )
      logger.debug('prompt-learning', 'Prompts gespeichert', {
        count: this.suggestions.length,
      })
    } catch (error: any) {
      logger.error('prompt-learning', 'Fehler beim Speichern in Storage', error)
      throw error
    }
  }

  private generateId(): string {
    return `prompt-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
  }
}

