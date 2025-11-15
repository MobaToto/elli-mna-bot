/**
 * Zentrale Type-Definitionen für Elli
 */

export interface Message {
  id: string
  role: 'user' | 'elli'
  content: string
  timestamp: Date
  isLoading?: boolean
  metadata?: {
    sources?: string[]
    confidence?: number
    actionTaken?: string
  }
}

export interface ChatContext {
  currentTask?: 'investor-search' | 'company-research' | 'crm-enrichment'
  targetCompany?: string
  criteria?: Record<string, any>
  results?: any[]
}

export interface DynamicsConnectionStatus {
  connected: boolean
  environmentUrl?: string
  lastSync?: Date
  error?: string
}

export interface ResearchResult {
  type: 'company' | 'contact' | 'investor'
  data: any
  sources: string[]
  confidence: number
  timestamp: Date
}

