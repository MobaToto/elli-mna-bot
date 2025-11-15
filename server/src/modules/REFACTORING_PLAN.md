# Refactoring Plan - Modulare Struktur

## Status

### ✅ Erstellt
1. **Core Module** (`core/`)
   - `types.ts` - Zentrale Type-Definitionen
   - `interfaces.ts` - Service-Interfaces
   - `errors.ts` - Error-Klassen
   - `logger.ts` - Logging-System
   - `ARCHITECTURE.md` - Architektur-Dokumentation

2. **Conversation Module** (`modules/conversation/`)
   - `conversationService.ts` - Haupt-Service
   - `index.ts` - Public API
   - `types.ts`, `interfaces.ts` - Types & Interfaces
   - `README.md` - Dokumentation

3. **AI Module** (`modules/ai/`)
   - `aiService.ts` - Haupt-Service (refactored)
   - `index.ts` - Public API
   - `types.ts`, `interfaces.ts` - Types & Interfaces

### 🔄 Zu migrieren

4. **Investor Research Module** (`modules/investor-research/`)
   - Migriere: `controllers/investorsController.ts`
   - Nutze: `services/dynamics365Service.ts`
   - Erstelle: `investorResearchService.ts`

5. **Company Research Module** (`modules/company-research/`)
   - Migriere: `controllers/companiesController.ts`
   - Nutze: `services/webCrawlerService.ts`
   - Erstelle: `companyResearchService.ts`

6. **CRM Enrichment Module** (`modules/crm-enrichment/`)
   - Migriere: `controllers/crmController.ts`
   - Nutze: `services/dynamics365Service.ts`
   - Erstelle: `crmEnrichmentService.ts`

7. **Prompt Learning Module** (`modules/prompt-learning/`)
   - Migriere: `services/promptLearningService.ts`
   - Erstelle: `promptLearningService.ts` (refactored)

## Migrations-Schritte

### Schritt 1: Investor Research Module
```typescript
// modules/investor-research/investorResearchService.ts
import { IInvestorResearchService } from '../../core/interfaces'
import { dynamics365Service } from '../../services/dynamics365Service'
```

### Schritt 2: Company Research Module
```typescript
// modules/company-research/companyResearchService.ts
import { ICompanyResearchService } from '../../core/interfaces'
import { webCrawlerService } from '../../services/webCrawlerService'
```

### Schritt 3: CRM Enrichment Module
```typescript
// modules/crm-enrichment/crmEnrichmentService.ts
import { ICRMEnrichmentService } from '../../core/interfaces'
import { dynamics365Service } from '../../services/dynamics365Service'
```

### Schritt 4: Prompt Learning Module
```typescript
// modules/prompt-learning/promptLearningService.ts
import { IPromptLearningService } from '../../core/interfaces'
```

### Schritt 5: Controller aktualisieren
- Controller nutzen jetzt die Module-Services
- Dependency Injection für Services

### Schritt 6: Index-Datei aktualisieren
- Alle Module initialisieren
- Dependency Injection Setup

## Vorteile der neuen Struktur

1. **Klar getrennte Verantwortlichkeiten**
2. **Einfacheres Testing** - Jedes Modul isoliert testbar
3. **Bessere Fehlerbehandlung** - Module-spezifische Errors
4. **Einfachere Erweiterungen** - Neue Features als Module hinzufügen
5. **Bessere Wartbarkeit** - Klare Struktur, einfacher zu verstehen

## Nächste Schritte

1. ✅ Core Module erstellt
2. ✅ Conversation Module erstellt
3. ✅ AI Module erstellt
4. ⏳ Investor Research Module migrieren
5. ⏳ Company Research Module migrieren
6. ⏳ CRM Enrichment Module migrieren
7. ⏳ Prompt Learning Module migrieren
8. ⏳ Controller refactoren
9. ⏳ Tests schreiben

