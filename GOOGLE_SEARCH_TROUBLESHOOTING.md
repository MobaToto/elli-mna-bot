# Google Custom Search - Fehlerbehebung

## ❌ Fehler 403: Forbidden

### Mögliche Ursachen und Lösungen

#### 1. Custom Search API nicht aktiviert
**Problem:** Die Custom Search API ist in der Google Cloud Console nicht aktiviert.

**Lösung:**
1. Öffnen Sie die [Google Cloud Console](https://console.cloud.google.com)
2. Wählen Sie Ihr Projekt aus
3. Navigieren Sie zu "APIs & Services" → "Bibliothek"
4. Suchen Sie nach "Custom Search API"
5. Klicken Sie auf "Aktivieren"
6. Warten Sie einige Sekunden, bis die API aktiviert ist

#### 2. API-Key hat keine Berechtigung
**Problem:** Der API-Key wurde erstellt, hat aber keine Berechtigung für die Custom Search API.

**Lösung:**
1. Öffnen Sie "APIs & Services" → "Anmeldedaten"
2. Klicken Sie auf Ihren API-Key
3. Unter "API-Einschränkungen":
   - Wählen Sie "Schlüssel einschränken"
   - Fügen Sie "Custom Search API" zur Liste hinzu
   - ODER wählen Sie "Nicht einschränken" (für Entwicklung)

#### 3. Falsche Search Engine ID (CX)
**Problem:** Die Search Engine ID gehört zu einem anderen Projekt oder ist falsch.

**Lösung:**
1. Öffnen Sie [Google Programmable Search](https://programmablesearchengine.google.com/)
2. Prüfen Sie, ob die Search Engine ID korrekt ist
3. Erstellen Sie eine neue Search Engine falls nötig
4. Kopieren Sie die korrekte Search Engine ID

#### 4. API-Key ist ungültig oder abgelaufen
**Problem:** Der API-Key wurde gelöscht, deaktiviert oder ist abgelaufen.

**Lösung:**
1. Öffnen Sie "APIs & Services" → "Anmeldedaten"
2. Prüfen Sie, ob der API-Key noch aktiv ist
3. Erstellen Sie einen neuen API-Key falls nötig
4. Aktualisieren Sie die Konfiguration in Elli

#### 5. Tägliches Quota überschritten
**Problem:** Das kostenlose Tageslimit wurde erreicht (100 Anfragen/Tag).

**Lösung:**
1. Prüfen Sie das Quota in der Google Cloud Console
2. Warten Sie bis zum nächsten Tag
3. Oder erhöhen Sie das Quota (kostenpflichtig)

#### 6. API-Key und Search Engine ID gehören zu verschiedenen Projekten
**Problem:** Der API-Key wurde in Projekt A erstellt, die Search Engine ID gehört zu Projekt B.

**Lösung:**
1. Stellen Sie sicher, dass beide zum gleichen Google Cloud Projekt gehören
2. Oder erstellen Sie beide im gleichen Projekt

## 🔍 Debugging-Schritte

### Schritt 1: API-Key prüfen
```bash
# Testen Sie den API-Key direkt
curl "https://www.googleapis.com/customsearch/v1?key=YOUR_API_KEY&cx=YOUR_SEARCH_ENGINE_ID&q=test"
```

### Schritt 2: Search Engine ID prüfen
- Öffnen Sie [Google Programmable Search](https://programmablesearchengine.google.com/)
- Prüfen Sie, ob die Search Engine aktiv ist
- Kopieren Sie die ID erneut

### Schritt 3: API-Status prüfen
1. Google Cloud Console → APIs & Services → Dashboard
2. Prüfen Sie, ob "Custom Search API" aktiviert ist
3. Prüfen Sie das Quota und die Nutzung

## ✅ Checkliste

- [ ] Custom Search API ist aktiviert
- [ ] API-Key ist aktiv und nicht abgelaufen
- [ ] API-Key hat Berechtigung für Custom Search API
- [ ] Search Engine ID ist korrekt
- [ ] API-Key und Search Engine ID gehören zum gleichen Projekt
- [ ] Tägliches Quota nicht überschritten
- [ ] Keine IP-Einschränkungen auf dem API-Key

## 📝 Häufige Fehlermeldungen

### "The request cannot be completed because you have exceeded your quota"
- **Ursache:** Tageslimit erreicht
- **Lösung:** Warten oder Quota erhöhen

### "Invalid API key"
- **Ursache:** API-Key ist falsch oder wurde gelöscht
- **Lösung:** Neuen API-Key erstellen

### "Invalid cx parameter"
- **Ursache:** Search Engine ID ist falsch
- **Lösung:** Korrekte ID aus Google Programmable Search kopieren

### "Access Not Configured"
- **Ursache:** Custom Search API nicht aktiviert
- **Lösung:** API in Google Cloud Console aktivieren

## 🔗 Nützliche Links

- [Google Cloud Console](https://console.cloud.google.com)
- [Custom Search API Dokumentation](https://developers.google.com/custom-search/v1/overview)
- [Google Programmable Search](https://programmablesearchengine.google.com/)
- [API-Key erstellen](https://console.cloud.google.com/apis/credentials)

