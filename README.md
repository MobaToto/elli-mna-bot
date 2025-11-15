# Elli - AI Chatbot für M&A Datenrecherche

Elli ist ein moderner, browser-basierter Chatbot, der speziell für die Datenrecherche im M&A (Mergers & Acquisitions) Bereich entwickelt wurde. Elli verbindet sich mit Microsoft Dynamics 365 Sales Dataverse und ermöglicht intelligente Recherchen von Investoren, Firmen und Kontakten.

## Features

- 🤖 **Intelligenter Chatbot**: Moderne, benutzerfreundliche Chat-Oberfläche mit 3-Spalten-Layout
- 🔗 **MS Dynamics 365 Integration**: Direkte Verbindung zum Dataverse für CRM-Daten
- 🌐 **Web-Recherche**: Automatische Recherche von Firmen und Kontakten im Internet
- 📊 **Investoren-Suche**: Identifizierung strategischer Investoren für Zielunternehmen
- 🧠 **Lernfähigkeit**: Elli lernt aus erlernten und vorgegebenen Prompt-Vorschlägen
- 💾 **CRM-Anreicherung**: Automatischer Import recherchierter Daten ins CRM
- 🗄️ **Orbis Integration**: Professionelle Unternehmensdatenbank von Bureau van Dijk
- 🎨 **Branding**: Logo und Banner Upload für vollständige Anpassung

## Layout

Elli verwendet ein modernes 3-Spalten-Layout:

- **Linke Spalte**: Haupt-Prompt-Vorschläge (bleiben immer sichtbar)
- **Mittlere Spalte**: Spezifische Fragen zu den ausgewählten Prompts
- **Rechte Spalte**: Chat-Interface mit Agent-Konversation

## Technologie-Stack

### Frontend
- **React 18** + **TypeScript**
- **Vite** (Build Tool)
- **Tailwind CSS** (Styling)
- **Lucide React** (Icons)
- **Axios** (API Client)

### Backend
- **Express.js** + **TypeScript**
- **OpenAI API** (AI-Integration)
- **MS Dynamics 365** (CRM-Integration)
- **Orbis API** (Unternehmensdatenbank)
- **Google Custom Search** (Web-Recherche)

## Installation

### Frontend

```bash
# Dependencies installieren
npm install

# Entwicklungsserver starten
npm run dev

# Production Build erstellen
npm run build
```

### Backend

```bash
cd server

# Dependencies installieren
npm install

# Entwicklungsserver starten
npm run dev
```

## Konfiguration

### Umgebungsvariablen (Backend)

Erstellen Sie eine `.env` Datei im `server/` Verzeichnis:

```env
PORT=3001
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4o

# MS Dynamics 365
DYNAMICS_ENVIRONMENT_URL=https://yourorg.crm.dynamics.com
DYNAMICS_CLIENT_ID=your-client-id
DYNAMICS_CLIENT_SECRET=your-client-secret
DYNAMICS_TENANT_ID=your-tenant-id

# Google Custom Search
GOOGLE_SEARCH_API_KEY=your-google-api-key
GOOGLE_SEARCH_ENGINE_ID=your-search-engine-id

# Orbis (optional)
ORBIS_API_TOKEN=your-orbis-api-token
ORBIS_BASE_URL=https://api.bvdinfo.com/v1
```

### Frontend

Erstellen Sie eine `.env` Datei im Root-Verzeichnis:

```env
VITE_API_BASE_URL=http://localhost:3001/api
```

## Projektstruktur

```
elli-ai/
├── src/                      # Frontend
│   ├── components/
│   │   ├── ChatInterface.tsx
│   │   ├── MessageList.tsx
│   │   ├── MainPrompts.tsx
│   │   ├── SpecificQuestions.tsx
│   │   ├── SettingsModal.tsx
│   │   └── Header.tsx
│   ├── services/
│   │   └── api.ts
│   └── App.tsx
├── server/                    # Backend
│   ├── src/
│   │   ├── modules/          # Kernmodule
│   │   ├── services/         # External Services
│   │   ├── routes/           # API Routes
│   │   └── config/           # Konfiguration
│   └── .env
├── public/
│   └── assets/               # Logo & Banner Uploads
└── README.md
```

## Externe Integrationen

### MS Dynamics 365
- OAuth 2.0 Client Credentials Flow
- Dataverse Web API
- Account und Contact Management

### Orbis (Bureau van Dijk)
- REST API Integration
- Unternehmensdaten und Finanzinformationen
- Eigentümerstruktur und Tochtergesellschaften

### Google Custom Search
- Erweiterte Web-Recherche
- Firmen- und Kontaktrecherche

## Entwicklung

Das Projekt verwendet:
- **TypeScript** für Type-Safety
- **Tailwind CSS** für modernes Styling
- **Vite** für schnelle Entwicklung und Builds
- **Modulare Architektur** für einfache Erweiterung

## Lizenz

Proprietär - Alle Rechte vorbehalten
