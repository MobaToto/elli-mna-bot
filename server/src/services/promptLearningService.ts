// Vereinfachte Version für Backend - kann später mit Datenbank erweitert werden

interface PromptSuggestion {
  id: string
  title: string
  prompt: string
  category: string
  usageCount: number
  successRate: number
  tags: string[]
}

class PromptLearningService {
  private suggestions: PromptSuggestion[] = []

  findSimilarPrompts(query: string, limit: number = 5): PromptSuggestion[] {
    const lowerQuery = query.toLowerCase()
    
    return this.suggestions
      .map((prompt) => {
        const relevance =
          (prompt.title.toLowerCase().includes(lowerQuery) ? 3 : 0) +
          (prompt.tags.filter((tag) => tag.toLowerCase().includes(lowerQuery)).length) +
          (prompt.prompt.toLowerCase().includes(lowerQuery) ? 1 : 0)
        
        return { prompt, relevance }
      })
      .filter((item) => item.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, limit)
      .map((item) => item.prompt)
  }

  recordUsage(promptId: string, success: boolean): void {
    const prompt = this.suggestions.find((s) => s.id === promptId)
    if (prompt) {
      prompt.usageCount++
      const successValue = success ? 1 : 0
      prompt.successRate = (prompt.successRate * (prompt.usageCount - 1) + successValue) / prompt.usageCount
    }
  }
}

export const promptLearningService = new PromptLearningService()

