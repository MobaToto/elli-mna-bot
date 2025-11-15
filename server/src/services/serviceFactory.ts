/**
 * Service Factory
 * 
 * Erstellt und konfiguriert alle Services mit Dependency Injection
 */

import { AIService } from '../modules/ai/index.js'
import { ConversationService } from '../modules/conversation/index.js'
import { InvestorResearchService } from '../modules/investor-research/index.js'
import { CompanyResearchService } from '../modules/company-research/index.js'
import { CRMEnrichmentService } from '../modules/crm-enrichment/index.js'
import { PromptLearningService } from '../modules/prompt-learning/index.js'
import { Dynamics365ServiceAdapter } from './dynamics365ServiceAdapter.js'
import { WebCrawlerServiceAdapter } from './webCrawlerServiceAdapter.js'

/**
 * Erstellt alle Services mit korrekten Dependencies
 */
export function createServices() {
  // External Services (Adapters)
  const dynamics365Service = new Dynamics365ServiceAdapter()
  const webCrawlerService = new WebCrawlerServiceAdapter()

  // Core Services
  const aiService = new AIService()
  const promptLearningService = new PromptLearningService()

  // Feature Services
  const investorResearchService = new InvestorResearchService(dynamics365Service)
  const companyResearchService = new CompanyResearchService(webCrawlerService)
  const crmEnrichmentService = new CRMEnrichmentService(dynamics365Service)

  // Conversation Service (koordiniert alle anderen)
  const conversationService = new ConversationService(
    aiService,
    investorResearchService,
    companyResearchService,
    crmEnrichmentService,
    promptLearningService
  )

  return {
    // Core Services
    aiService,
    promptLearningService,
    conversationService,

    // Feature Services
    investorResearchService,
    companyResearchService,
    crmEnrichmentService,

    // External Services
    dynamics365Service,
    webCrawlerService,
  }
}

// Singleton Instance
let servicesInstance: ReturnType<typeof createServices> | null = null

export function getServices() {
  if (!servicesInstance) {
    servicesInstance = createServices()
  }
  return servicesInstance
}

