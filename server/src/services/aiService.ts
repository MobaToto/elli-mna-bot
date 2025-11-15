import OpenAI from 'openai'
import { getOpenAIConfig } from '../config/secrets.js'

let openaiInstance: OpenAI | null = null

async function getOpenAI(): Promise<OpenAI> {
  if (!openaiInstance) {
    const config = await getOpenAIConfig()
    openaiInstance = new OpenAI({
      apiKey: config.apiKey || '',
    })
  }
  return openaiInstance
}

interface PromptSuggestion {
  prompt: string
  title: string
}

export const aiService = {
  async generateResponse(
    message: string,
    context?: Record<string, any>,
    suggestions?: PromptSuggestion[]
  ): Promise<string> {
    const config = await getOpenAIConfig()
    
    // Wenn keine API-Key gesetzt ist, verwende Fallback
    if (!config.apiKey) {
      return this.generateFallbackResponse(message, context)
    }

    try {
      const systemPrompt = this.buildSystemPrompt(context, suggestions)
      const openai = await getOpenAI()
      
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
        temperature: 0.7,
        max_tokens: 1000,
      })

      return completion.choices[0]?.message?.content || 'Entschuldigung, ich konnte keine Antwort generieren.'
    } catch (error: any) {
      console.error('OpenAI API Fehler:', error)
      return this.generateFallbackResponse(message, context)
    }
  },

  buildSystemPrompt(context?: Record<string, any>, suggestions?: PromptSuggestion[]): string {
    let prompt = `Du bist Elli, ein professioneller AI-Assistent für M&A (Mergers & Acquisitions) Datenrecherche.

Deine Hauptaufgaben sind:
1. Strategische Investoren für Zielunternehmen identifizieren
2. Firmen und Kontakte im Web recherchieren
3. CRM-Systeme (Microsoft Dynamics 365) anreichern

Antworte präzise, professionell und hilfreich auf Deutsch.`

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
  },

  generateFallbackResponse(message: string, context?: Record<string, any>): string {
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
  },
}

