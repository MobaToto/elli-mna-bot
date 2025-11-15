# Conversation Module

## Verantwortlichkeiten

- Message-Handling und Verarbeitung
- Intent-Erkennung und -Routing
- Conversation State Management
- Koordination zwischen anderen Modulen

## Abhängigkeiten

- AI Service (für allgemeine Antworten)
- Investor Research Service (für Investoren-Suche)
- Company Research Service (für Firmenrecherche)
- CRM Enrichment Service (für CRM-Import)
- Prompt Learning Service (für Prompt-Vorschläge)

## Verwendung

```typescript
import { ConversationService } from './modules/conversation'

const conversationService = new ConversationService(
  aiService,
  investorResearchService,
  companyResearchService,
  crmEnrichmentService,
  promptLearningService
)

const message = await conversationService.handleMessage('Suche Investoren für Tech-Firma')
```

## Erweiterungen

- NLP-basierte Intent-Erkennung
- Context-Management mit Persistenz
- Multi-Turn Conversations
- Conversation History

