# Settings - Installationsroutine Dokumentation

## ✅ Implementiert

### Frontend-Komponente (`src/components/Settings.tsx`)

**Features:**
- ✅ Schritt-für-Schritt Installationsroutine
- ✅ Fortschrittsanzeige (Progress Bar)
- ✅ 3 Konfigurationsschritte:
  1. OpenAI API (erforderlich)
  2. Microsoft Dynamics 365 (optional)
  3. Google Custom Search (optional)
- ✅ Detaillierte Anleitungen pro Schritt
- ✅ Test-Funktionen für jede Verbindung
- ✅ Visuelles Feedback (Checkmarks, Status-Badges)
- ✅ Starkpartners Farbschema

### Backend-Routes (`server/src/routes/settings.ts`)

**Endpoints:**
- `GET /api/settings/status` - Status aller Konfigurationen
- `POST /api/settings/openai` - OpenAI Konfiguration speichern
- `POST /api/settings/dynamics365` - Dynamics 365 Konfiguration speichern
- `POST /api/settings/google-search` - Google Search Konfiguration speichern
- `POST /api/settings/test/openai` - OpenAI Verbindung testen
- `POST /api/settings/test/dynamics365` - Dynamics 365 Verbindung testen
- `POST /api/settings/test/google-search` - Google Search Verbindung testen

**Funktionen:**
- ✅ Speichert Konfigurationen in `.env` Datei
- ✅ Validiert Eingaben
- ✅ Testet Verbindungen
- ✅ Lädt Secrets neu nach Speicherung

## 📋 Schritt-für-Schritt Anleitungen

### 1. OpenAI API

**Anleitung in der UI:**
1. Öffnen Sie platform.openai.com/api-keys
2. Erstellen Sie einen neuen API-Key
3. Kopieren Sie den Key (beginnt mit "sk-")
4. Fügen Sie ihn in das Formular ein
5. Wählen Sie das Modell (Standard: GPT-4 Turbo)
6. Speichern Sie die Konfiguration

**Erforderlich:** ✅ Ja

### 2. Microsoft Dynamics 365

**Anleitung in der UI:**
1. Öffnen Sie das Azure Portal
2. Navigieren Sie zu "Azure Active Directory" → "App-Registrierungen"
3. Erstellen Sie eine neue Registrierung (Name: z.B. "Elli AI")
4. Notieren Sie die **Application (Client) ID** → Client ID
5. Notieren Sie die **Directory (Tenant) ID** → Tenant ID
6. Erstellen Sie unter "Zertifikate & Geheimnisse" ein neues Client-Geheimnis → Client Secret
7. Fügen Sie unter "API-Berechtigungen" die Berechtigung "Dynamics CRM" hinzu
8. Geben Sie die Werte im Formular ein:
   - Environment URL (z.B. https://yourorg.crm.dynamics.com)
   - Client ID
   - Client Secret
   - Tenant ID
9. Speichern und testen Sie die Verbindung

**Erforderlich:** ❌ Nein (optional)

### 3. Google Custom Search

**Anleitung in der UI:**
1. Öffnen Sie die Google Cloud Console
2. Erstellen Sie ein neues Projekt oder wählen Sie ein bestehendes
3. Aktivieren Sie die "Custom Search API" im API-Dashboard
4. Erstellen Sie unter "Anmeldedaten" einen API-Schlüssel → API-Key
5. Öffnen Sie Google Programmable Search
6. Erstellen Sie eine neue Suchmaschine (z.B. "Ganzes Web")
7. Notieren Sie die **Search Engine ID (CX)** → Search Engine ID
8. Geben Sie die Werte im Formular ein:
   - API-Key
   - Search Engine ID
9. Speichern und testen Sie die Verbindung

**Erforderlich:** ❌ Nein (optional)

## 🎨 UI-Features

### Fortschrittsanzeige
- Zeigt abgeschlossene Schritte an
- Prozentanzeige
- Visueller Progress Bar

### Status-Badges
- ✅ Grün: Konfiguriert
- ⚠️ Gelb: Bereit (teilweise konfiguriert)
- ❌ Grau: Nicht konfiguriert

### Interaktive Elemente
- Aufklappbare Schritte (Chevron-Icon)
- Test-Buttons für konfigurierte Verbindungen
- Validierung in Echtzeit
- Error-Messages bei Fehlern

### Design
- Starkpartners Farbschema (Rot/Dunkelgrau)
- Professionelle Formatierung
- Responsive Layout
- Klare Hierarchie

## 🔧 Technische Details

### Speicherung
- Konfigurationen werden in `server/.env` gespeichert
- Automatische Aktualisierung bestehender Werte
- Neue Werte werden hinzugefügt
- Secrets werden nach Speicherung neu geladen

### Validierung
- OpenAI: API-Key erforderlich
- Dynamics 365: Alle 4 Felder erforderlich, URL-Validierung
- Google Search: API-Key und Search Engine ID erforderlich

### Test-Funktionen
- OpenAI: Testet mit minimaler API-Anfrage
- Dynamics 365: Initialisiert und testet Verbindung
- Google Search: Testet mit einfacher Suche

## 📝 Verwendung

1. **Öffnen Sie die Sidebar** (Menü-Icon oben links)
2. **Klicken Sie auf "Einstellungen"**
3. **Folgen Sie den Schritt-für-Schritt Anleitungen**
4. **Speichern Sie jede Konfiguration**
5. **Testen Sie die Verbindungen** (Button erscheint nach Speicherung)

## ✅ Status

- ✅ Frontend-Komponente erstellt
- ✅ Backend-Routes implementiert
- ✅ Schritt-für-Schritt Anleitungen
- ✅ Test-Funktionen
- ✅ Validierung
- ✅ Error-Handling
- ✅ Starkpartners Design

Die Installationsroutine ist vollständig implementiert und einsatzbereit!

