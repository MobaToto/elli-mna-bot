# Elli - AI Chatbot für M&A Datenrecherche

Elli ist ein moderner, browser-basierter Chatbot, der speziell für die Datenrecherche im M&A (Mergers & Acquisitions) Bereich entwickelt wurde. Elli verbindet sich mit Microsoft Dynamics 365 Sales Dataverse und ermöglicht intelligente Recherchen von Investoren, Firmen und Kontakten.

## Features

- 🤖 **Intelligenter Chatbot**: Moderne, benutzerfreundliche Chat-Oberfläche
- 🔗 **MS Dynamics 365 Integration**: Direkte Verbindung zum Dataverse für CRM-Daten
- 🌐 **Web-Recherche**: Automatische Recherche von Firmen und Kontakten im Internet
- 📊 **Investoren-Suche**: Identifizierung strategischer Investoren für Zielunternehmen
- 🧠 **Lernfähigkeit**: Elli lernt aus erlernten und vorgegebenen Prompt-Vorschlägen
- 💾 **CRM-Anreicherung**: Automatischer Import recherchierter Daten ins CRM

## Technologie-Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **API Client**: Axios

## Installation

```bash
# Dependencies installieren
npm install

# Entwicklungsserver starten
npm run dev

# Production Build erstellen
npm run build
```

## Projektstruktur

```
elli-ai/
├── src/
│   ├── components/          # React Komponenten
│   │   ├── ChatInterface.tsx
│   │   ├── MessageList.tsx
│   │   ├── PromptSuggestions.tsx
│   │   ├── Sidebar.tsx
│   │   └── Header.tsx
│   ├── services/           # Service Layer
│   │   ├── api.ts          # API Client
│   │   ├── dynamics365.ts  # MS Dynamics Integration
│   │   ├── webCrawler.ts   # Web-Recherche Service
│   │   └── promptLearning.ts # Prompt Learning System
│   ├── types/              # TypeScript Definitionen
│   ├── App.tsx             # Hauptkomponente
│   └── main.tsx            # Entry Point
├── package.json
└── README.md
```

## Konfiguration

### MS Dynamics 365 Verbindung

Die Verbindung zu Dynamics 365 wird über die `dynamics365.ts` Service-Datei konfiguriert. Für die Authentifizierung benötigen Sie:

- Environment URL (z.B. `https://yourorg.crm.dynamics.com`)
- Client ID (Azure App Registration)
- Client Secret (für Service Principal)
- Tenant ID

### Umgebungsvariablen

Erstellen Sie eine `.env` Datei:

```env
VITE_API_BASE_URL=http://localhost:3001/api
VITE_DYNAMICS_ENVIRONMENT_URL=https://yourorg.crm.dynamics.com
VITE_DYNAMICS_CLIENT_ID=your-client-id
VITE_DYNAMICS_TENANT_ID=your-tenant-id
```

## Nächste Schritte

1. **Backend-API entwickeln**: Erstellen Sie eine Backend-API, die die Chat-Logik, AI-Integration und Datenverarbeitung übernimmt
2. **MS Dynamics Authentifizierung**: Implementieren Sie OAuth 2.0 Flow für Dynamics 365
3. **Web-Crawling**: Integrieren Sie Crawling-Lösungen für Firmen- und Kontaktrecherche
4. **AI-Integration**: Verbinden Sie Elli mit einer AI-API (z.B. OpenAI, Azure OpenAI)
5. **Datenvalidierung**: Implementieren Sie robuste Datenvalidierung und -bereinigung

## Entwicklung

Das Projekt verwendet:
- **TypeScript** für Type-Safety
- **Tailwind CSS** für modernes Styling
- **Vite** für schnelle Entwicklung und Builds

## Lizenz

Proprietär - Alle Rechte vorbehalten

