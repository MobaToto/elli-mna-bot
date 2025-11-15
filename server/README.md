# Elli AI Backend Server

Backend-API für den Elli AI Chatbot.

## Installation

```bash
cd server
npm install
```

## Konfiguration

### Secrets-Manager

Elli verwendet einen flexiblen Secrets-Manager, der verschiedene Backends unterstützt:

**Lokale Entwicklung (.env Datei):**
```bash
# Erstellen Sie eine .env Datei im server/ Ordner
OPENAI_API_KEY=your-openai-key
DYNAMICS_ENVIRONMENT_URL=https://yourorg.crm.dynamics.com
DYNAMICS_CLIENT_ID=your-client-id
DYNAMICS_CLIENT_SECRET=your-client-secret
DYNAMICS_TENANT_ID=your-tenant-id
```

**Produktion (Azure Key Vault / AWS Secrets Manager):**
Siehe [SECRETS_MANAGER.md](./SECRETS_MANAGER.md) für Details.

Der Secrets-Manager erkennt automatisch das beste Backend basierend auf Umgebungsvariablen.

## Entwicklung

```bash
npm run dev
```

Der Server läuft dann auf `http://localhost:3001`

## Production Build

```bash
npm run build
npm start
```

## API Endpoints

### Chat
- `POST /api/chat` - Sende eine Nachricht an Elli

### Investoren
- `POST /api/investors/search` - Suche Investoren

### Firmen
- `POST /api/companies/research` - Recherchiere Firmen

### CRM
- `POST /api/crm/enrich` - Reichere CRM an

### Secrets Manager
- `GET /api/secrets/status` - Zeigt aktuellen Secrets-Backend
- `POST /api/secrets/reload` - Lädt Secrets neu

### Health Check
- `GET /health` - Server Status

