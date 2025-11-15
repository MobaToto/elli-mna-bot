# Elli AI - Modulare Struktur

## Übersicht

Elli AI ist jetzt in 6 klar getrennte Kernmodule strukturiert:

```
server/src/
├── core/                          # Shared Core Components
│   ├── types.ts                   # Zentrale Types
│   ├── interfaces.ts             # Service Interfaces
│   ├── errors.ts                 # Error Classes
│   ├── logger.ts                 # Logging
│   └── ARCHITECTURE.md           # Architektur-Dokumentation
│
├── modules/                       # Kernmodule
│   ├── conversation/             # 1. Conversation Management
│   │   ├── conversationService.ts
│   │   ├── index.ts
│   │   ├── types.ts
│   │   ├── interfaces.ts
│   │   └── README.md
│   │
│   ├── ai/                       # 2. AI Service
│   │   ├── aiService.ts
│   │   ├── index.ts
│   │   ├── types.ts
│   │   └── interfaces.ts
│   │
│   ├── investor-research/        # 3. Investor Research
│   │   ├── investorResearchService.ts
│   │   ├── index.ts
│   │   ├── types.ts
│   │   └── interfaces.ts
│   │
│   ├── company-research/         # 4. Company Research
│   │   ├── companyResearchService.ts
│   │   ├── index.ts
│   │   ├── types.ts
│   │   └── interfaces.ts
│   │
│   ├── crm-enrichment/           # 5. CRM Enrichment
│   │   ├── crmEnrichmentService.ts
│   │   ├── index.ts
│   │   ├── types.ts
│   │   └── interfaces.ts
│   │
│   └── prompt-learning/          # 6. Prompt Learning
│       ├── promptLearningService.ts
│       ├── index.ts
│       ├── types.ts
│       └── interfaces.ts
│
├── services/                      # External Services
│   ├── dynamics365Service.ts     # Dynamics 365 Integration
│   ├── webCrawlerService.ts      # Web Crawling
│   └── secretsManager.ts         # Secrets Management
│
├── controllers/                    # HTTP Controllers
│   ├── chatController.ts
│   ├── investorsController.ts
│   ├── companiesController.ts
│   ├── crmController.ts
│   └── dynamicsController.ts
│
└── routes/                        # Express Routes
    ├── chat.ts
    ├── investors.ts
    ├── companies.ts
    ├── crm.ts
    └── dynamics.ts
```

## Die 6 Kernmodule

### 1. Conversation Module
**Zuständig für:** Chat-Interface, Intent-Erkennung, Message-Routing

**Dependencies:**
- AI Service
- Investor Research Service
- Company Research Service
- CRM Enrichment Service
- Prompt Learning Service

### 2. AI Module
**Zuständig für:** OpenAI Integration, Response Generation

**Dependencies:**
- Secrets Manager

### 3. Investor Research Module
**Zuständig für:** Strategische Investoren-Suche

**Dependencies:**
- Dynamics 365 Service

### 4. Company Research Module
**Zuständig für:** Firmenrecherche im Web

**Dependencies:**
- Web Crawler Service

### 5. CRM Enrichment Module
**Zuständig für:** Datenimport in Dynamics 365

**Dependencies:**
- Dynamics 365 Service
- Company Research Module

### 6. Prompt Learning Module
**Zuständig für:** Prompt-Vorschläge und Learning

**Dependencies:**
- Keine (Standalone)

## Vorteile

1. **Separation of Concerns** - Jedes Modul hat klare Verantwortlichkeit
2. **Testability** - Module können isoliert getestet werden
3. **Maintainability** - Einfacher zu verstehen und zu warten
4. **Extensibility** - Neue Features können als Module hinzugefügt werden
5. **Error Isolation** - Fehler in einem Modul beeinträchtigen andere nicht

## Migration

Die bestehenden Services werden schrittweise in die Module-Struktur migriert:
- Alte Services bleiben vorerst bestehen
- Neue Module-Services werden erstellt
- Controller werden schrittweise aktualisiert
- Alte Services werden entfernt, sobald Migration abgeschlossen

