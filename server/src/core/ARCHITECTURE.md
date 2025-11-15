# Elli AI - Modulare Architektur

## Übersicht

Elli AI ist in 6 klar getrennte Kernmodule strukturiert, die unabhängig voneinander entwickelt, getestet und erweitert werden können.

## Die 6 Kernmodule

### 1. Conversation Management (`modules/conversation/`)
**Verantwortlich für:**
- Chat-Interface und Message-Handling
- Intent-Erkennung und -Routing
- Conversation State Management
- User-Input Verarbeitung

**Abhängigkeiten:**
- AI Service (für Antworten)
- Andere Module (für spezifische Aktionen)

### 2. AI Service (`modules/ai/`)
**Verantwortlich für:**
- OpenAI/Azure OpenAI Integration
- Response Generation
- System Prompts
- AI-Konfiguration

**Abhängigkeiten:**
- Secrets Manager (für API-Keys)

### 3. Investor Research (`modules/investor-research/`)
**Verantwortlich für:**
- Strategische Investoren-Suche
- Dynamics 365 Datenabfrage
- Investor-Profile Matching
- Investment-Kriterien Filterung

**Abhängigkeiten:**
- Dynamics 365 Service
- CRM Service (für Datenanreicherung)

### 4. Company Research (`modules/company-research/`)
**Verantwortlich für:**
- Firmenrecherche im Web
- Google Custom Search Integration
- Datenvalidierung und -bereinigung
- Ergebnis-Ranking

**Abhängigkeiten:**
- Web Crawler Service
- Google Search API

### 5. CRM Enrichment (`modules/crm-enrichment/`)
**Verantwortlich für:**
- Datenimport in Dynamics 365
- Duplikatserkennung
- Datenvalidierung vor Import
- Batch-Processing

**Abhängigkeiten:**
- Dynamics 365 Service
- Company Research (für Datenquellen)

### 6. Prompt Learning (`modules/prompt-learning/`)
**Verantwortlich für:**
- Prompt-Vorschläge Management
- Learning aus Nutzerinteraktionen
- Prompt-Kategorisierung
- Success-Rate Tracking

**Abhängigkeiten:**
- Keine (Standalone)

## Shared Components

### Core (`core/`)
- Interfaces und Contracts
- Error Handling
- Logging
- Configuration
- Types

### Services (`services/`)
- External Service Integrations
- Dynamics 365 Service
- Web Crawler Service
- Secrets Manager

## Architektur-Prinzipien

1. **Separation of Concerns**: Jedes Modul hat eine klare Verantwortlichkeit
2. **Dependency Injection**: Module kommunizieren über Interfaces
3. **Error Isolation**: Fehler in einem Modul beeinträchtigen andere nicht
4. **Testability**: Jedes Modul kann isoliert getestet werden
5. **Extensibility**: Neue Features können einfach hinzugefügt werden

## Module-Struktur

Jedes Modul folgt dieser Struktur:

```
modules/[module-name]/
├── index.ts                 # Public API des Moduls
├── types.ts                 # Module-spezifische Types
├── interfaces.ts            # Module Interfaces
├── [module]Service.ts      # Haupt-Service
├── [module]Controller.ts   # HTTP Controller (optional)
├── [module]Router.ts        # Express Router (optional)
├── errors.ts                # Module-spezifische Errors
├── utils.ts                 # Helper-Funktionen
└── README.md                # Modul-Dokumentation
```

## Kommunikation zwischen Modulen

Module kommunizieren über:
1. **Interfaces** - Definierte Contracts
2. **Events** - Für asynchrone Kommunikation (optional)
3. **Shared Types** - Gemeinsame Datentypen

## Fehlerbehandlung

Jedes Modul hat:
- Eigene Error-Klassen
- Error-Handler
- Logging
- Fallback-Strategien

## Testing

Jedes Modul kann isoliert getestet werden:
- Unit Tests pro Modul
- Integration Tests für Module-Kommunikation
- Mock-Interfaces für Dependencies

