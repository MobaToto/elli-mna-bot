# Secrets Manager Dokumentation

Der Secrets-Manager bietet eine sichere und flexible Lösung für die Verwaltung von API-Keys und anderen sensiblen Daten.

## Unterstützte Backends

### 1. Local (.env Datei) - Standard für Entwicklung
Verwendet eine lokale `.env` Datei im Server-Ordner.

**Konfiguration:**
```bash
# Keine zusätzliche Konfiguration nötig
# Erstelle einfach eine .env Datei im server/ Ordner
```

**Vorteile:**
- Einfach für lokale Entwicklung
- Keine zusätzlichen Dependencies
- Funktioniert sofort

**Nachteile:**
- Nicht für Produktion geeignet
- Secrets werden in Dateisystem gespeichert

### 2. Azure Key Vault - Für Azure-Umgebungen
Verwendet Azure Key Vault für sichere Secrets-Verwaltung.

**Konfiguration:**
```bash
# Setze Umgebungsvariable
export AZURE_KEY_VAULT_NAME=your-keyvault-name

# Oder in .env:
AZURE_KEY_VAULT_NAME=your-keyvault-name
```

**Installation:**
```bash
cd server
npm install @azure/keyvault-secrets @azure/identity
```

**Vorteile:**
- Hochsicher
- Integriert mit Azure-Umgebungen
- Automatische Rotation möglich
- Audit-Logging

**Setup:**
1. Erstelle Azure Key Vault im Azure Portal
2. Erstelle Service Principal mit Zugriff auf Key Vault
3. Setze Umgebungsvariable `AZURE_KEY_VAULT_NAME`
4. Secrets werden automatisch aus Key Vault geladen

### 3. AWS Secrets Manager - Für AWS-Umgebungen
Verwendet AWS Secrets Manager für sichere Secrets-Verwaltung.

**Konfiguration:**
```bash
# Setze Umgebungsvariablen
export AWS_SECRETS_MANAGER_SECRET_NAME=elli-ai-secrets
export AWS_REGION=eu-central-1

# Oder in .env:
AWS_SECRETS_MANAGER_SECRET_NAME=elli-ai-secrets
AWS_REGION=eu-central-1
```

**Installation:**
```bash
cd server
npm install @aws-sdk/client-secrets-manager
```

**Vorteile:**
- Hochsicher
- Integriert mit AWS-Umgebungen
- Automatische Rotation möglich
- IAM-basierte Zugriffskontrolle

**Setup:**
1. Erstelle Secret in AWS Secrets Manager
2. Speichere Secrets als JSON:
```json
{
  "OPENAI_API_KEY": "your-key",
  "DYNAMICS_CLIENT_SECRET": "your-secret"
}
```
3. Gewähre IAM-Rolle Zugriff auf Secret
4. Setze Umgebungsvariablen

### 4. Environment Variables - Für Container/Cloud
Verwendet direkt System-Umgebungsvariablen.

**Konfiguration:**
```bash
# Setze SECRETS_BACKEND=env
export SECRETS_BACKEND=env
export OPENAI_API_KEY=your-key
export DYNAMICS_CLIENT_SECRET=your-secret
```

**Vorteile:**
- Funktioniert mit Docker, Kubernetes, etc.
- Keine zusätzlichen Dependencies
- Standard für Cloud-Deployments

## Verwendung

### Secrets laden
```typescript
import { secretsManager } from './services/secretsManager'

// Lade alle Secrets
const secrets = await secretsManager.loadSecrets()

// Lade einzelnes Secret
const apiKey = await secretsManager.getSecret('OPENAI_API_KEY')
```

### Konfiguration verwenden
```typescript
import { getOpenAIConfig, getDynamicsConfig } from './config/secrets'

// OpenAI Config
const openaiConfig = await getOpenAIConfig()
// { apiKey: '...', model: 'gpt-4-turbo-preview' }

// Dynamics Config
const dynamicsConfig = await getDynamicsConfig()
// { environmentUrl: '...', clientId: '...', ... }
```

## API Endpoints

### GET /api/secrets/status
Zeigt den aktuellen Secrets-Manager Status.

**Response:**
```json
{
  "backend": "local",
  "message": "Verwendet local Secrets-Backend"
}
```

### POST /api/secrets/reload
Lädt Secrets neu (nur für lokale Entwicklung).

**Response:**
```json
{
  "message": "Secrets erfolgreich neu geladen"
}
```

## Sicherheitshinweise

1. **Niemals Secrets in Git committen**
   - `.env` ist bereits in `.gitignore`
   - Prüfe vor jedem Commit

2. **Produktion:**
   - Verwende Azure Key Vault oder AWS Secrets Manager
   - Niemals `.env` Dateien in Produktion

3. **Rotation:**
   - Rotiere Secrets regelmäßig
   - Cloud-Secrets-Manager unterstützen automatische Rotation

4. **Zugriffskontrolle:**
   - Minimale Berechtigungen (Principle of Least Privilege)
   - Audit-Logging aktivieren

## Migration zwischen Backends

### Von Local zu Azure Key Vault:
1. Erstelle Key Vault
2. Importiere Secrets in Key Vault
3. Setze `AZURE_KEY_VAULT_NAME`
4. Server startet automatisch mit Key Vault

### Von Local zu AWS Secrets Manager:
1. Erstelle Secret in Secrets Manager
2. Speichere Secrets als JSON
3. Setze `AWS_SECRETS_MANAGER_SECRET_NAME`
4. Server startet automatisch mit Secrets Manager

## Troubleshooting

### Secrets werden nicht geladen
- Prüfe Backend-Konfiguration
- Prüfe Umgebungsvariablen
- Prüfe Logs für Fehlermeldungen

### Azure Key Vault Fehler
- Prüfe Service Principal Berechtigungen
- Prüfe Key Vault Zugriffspolitik
- Prüfe Netzwerk-Zugriff

### AWS Secrets Manager Fehler
- Prüfe IAM-Rolle Berechtigungen
- Prüfe Secret Name
- Prüfe Region-Konfiguration

