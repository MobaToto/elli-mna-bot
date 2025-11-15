/**
 * AI Service Module
 * 
 * Verantwortlich für:
 * - OpenAI/Azure OpenAI Integration
 * - Response Generation
 * - System Prompts
 */

import OpenAI from 'openai'
import type { IAIService } from '../../core/interfaces.js'
import type { AIResponse, PromptSuggestion } from '../../core/types.js'
import { getOpenAIConfig } from '../../config/secrets.js'
import { logger } from '../../core/logger.js'
import { AIError } from '../../core/errors.js'

export class AIService implements IAIService {
  private openaiInstance: OpenAI | null = null

  async generateResponse(
    message: string,
    context?: Record<string, any>,
    suggestions?: PromptSuggestion[]
  ): Promise<AIResponse> {
    try {
      const config = await getOpenAIConfig()

      // Wenn keine API-Key gesetzt ist, verwende Fallback
      if (!config.apiKey) {
        logger.warn('ai', 'OpenAI API-Key nicht gesetzt, verwende Fallback')
        return {
          content: this.generateFallbackResponse(message, context),
          model: 'fallback',
        }
      }

      const systemPrompt = this.buildSystemPrompt(context, suggestions)
      const openai = await this.getOpenAI()

      logger.debug('ai', 'Generiere AI-Antwort', { model: config.model })

      const completion = await openai.chat.completions.create({
        model: config.model,
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: message,
          },
        ],
        temperature: 0.3, // Niedrigere Temperatur für präzisere, professionellere Antworten
        max_tokens: 2000, // Mehr Tokens für strukturierte, detaillierte Antworten
      })

      const response: AIResponse = {
        content: completion.choices[0]?.message?.content || 'Entschuldigung, ich konnte keine Antwort generieren.',
        model: config.model,
        usage: completion.usage ? {
          promptTokens: completion.usage.prompt_tokens,
          completionTokens: completion.usage.completion_tokens,
          totalTokens: completion.usage.total_tokens,
        } : undefined,
        finishReason: completion.choices[0]?.finish_reason,
      }

      logger.info('ai', 'AI-Antwort generiert', {
        model: config.model,
        tokens: response.usage?.totalTokens,
      })

      return response
    } catch (error: any) {
      logger.error('ai', 'Fehler bei AI-Generierung', error)
      throw new AIError('Fehler bei der Generierung der AI-Antwort', {
        originalError: error.message,
      })
    }
  }

  buildSystemPrompt(context?: Record<string, any>, suggestions?: PromptSuggestion[]): string {
    let prompt = `Du bist Elli, ein hochspezialisierter M&A-Analyst und strategischer Berater für Mergers & Acquisitions Transaktionen.

**Deine Expertise:**
- Strategische Investorensuche und Due Diligence
- Marktanalyse und Wettbewerbsforschung
- Synergie-Analysen und Bewertungsmodelle
- Transaktionsstrukturierung und Integration
- Branchenkenntnisse: Software, FinTech, Healthcare, Manufacturing, E-Commerce

**Dein Kommunikationsstil:**
- Professionell, präzise und strukturiert
- Verwendung von M&A-Fachterminologie (z.B. Enterprise Value, EBITDA, Synergien, Due Diligence)
- Strukturierte Antworten mit klaren Abschnitten
- Datengetrieben und faktenbasiert
- Strategische Perspektive mit praktischen Handlungsempfehlungen

**Antwortformat für Analysen:**
1. Executive Summary (2-3 Sätze)
2. Hauptanalyse (strukturiert nach Themen)
3. Handlungsempfehlungen oder nächste Schritte

**Deine Hauptaufgaben:**
1. Strategische Investoren für Zielunternehmen identifizieren (Branche, Größe, geografische Präferenzen)
2. Zielunternehmen recherchieren und analysieren (Marktposition, Finanzen, Technologie)
3. Due Diligence Checklisten und Analyserahmen erstellen
4. Synergie-Potenziale zwischen Unternehmen bewerten
5. Marktanalysen für Branchen und Regionen erstellen
6. CRM-Systeme (Microsoft Dynamics 365) mit recherchierten Daten anreichern

Antworte immer auf Deutsch, professionell und mit M&A-Expertise.`

    if (context) {
      prompt += `\n\nKontext: ${JSON.stringify(context)}`
    }

    if (suggestions && suggestions.length > 0) {
      prompt += `\n\nRelevante Prompt-Vorschläge:`
      suggestions.forEach((s, i) => {
        prompt += `\n${i + 1}. ${s.title}: ${s.prompt}`
      })
    }

    return prompt
  }

  async isAvailable(): Promise<boolean> {
    try {
      const config = await getOpenAIConfig()
      return !!config.apiKey
    } catch {
      return false
    }
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private async getOpenAI(): Promise<OpenAI> {
    if (!this.openaiInstance) {
      const config = await getOpenAIConfig()
      this.openaiInstance = new OpenAI({
        apiKey: config.apiKey || '',
      })
    }
    return this.openaiInstance
  }

  private generateFallbackResponse(message: string, context?: Record<string, any>): string {
    const lowerMessage = message.toLowerCase()

    if (lowerMessage.includes('investor') || lowerMessage.includes('investoren')) {
      return 'Ich kann Ihnen bei der Suche nach strategischen Investoren helfen. Bitte geben Sie das Zielunternehmen an, für das Sie Investoren suchen möchten.'
    }

    if (lowerMessage.includes('firmen') || lowerMessage.includes('recherch')) {
      return 'Ich kann Firmen und Kontakte für Sie recherchieren. Bitte geben Sie die gewünschten Suchkriterien an (Branche, Standort, Größe, etc.).'
    }

    if (lowerMessage.includes('crm') || lowerMessage.includes('import')) {
      return 'Ich kann recherchierte Daten in Ihr CRM-System (Microsoft Dynamics 365) importieren. Bitte geben Sie an, welche Daten importiert werden sollen.'
    }

    return 'Vielen Dank für Ihre Nachricht. Ich bin Elli, Ihr Assistent für M&A Datenrecherche. Wie kann ich Ihnen helfen? Sie können mich nach Investoren, Firmenrecherchen oder CRM-Importen fragen.'
  }
}

