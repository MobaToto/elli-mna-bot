# Frontend Test - Anleitung

## ✅ Status

- **Frontend:** http://localhost:5173 (läuft)
- **Backend:** http://localhost:3001 (läuft)

## 🧪 Test im Browser

1. **Öffnen Sie:** http://localhost:5173

2. **Testen Sie folgende Fragen:**

### Test 1: Einfache Firmenrecherche
```
Recherchiere Firmen im Bereich Healthcare IT mit Fokus auf Telemedizin
```

### Test 2: Investorensuche
```
Suche strategische Investoren für ein FinTech-Unternehmen mit 50-100 Mio. EUR Umsatz
```

### Test 3: Unternehmensanalyse (sollte als allgemeine M&A-Frage behandelt werden)
```
Analysiere das Unternehmen www.evy-solutions.de und identifiziere passende Investoren
```

### Test 4: Due Diligence Frage
```
Welche strategischen Überlegungen sollten bei einer Due Diligence für ein SaaS-Unternehmen berücksichtigt werden?
```

### Test 5: Synergie-Analyse
```
Identifiziere potenzielle Synergien zwischen einem Logistik-Softwareanbieter und einem E-Commerce-Plattformbetreiber
```

## 🎨 Design-Checkliste

- [ ] **Farbschema:** Rot (`#DC2626`) und Dunkelgrau (`#374151`) sichtbar
- [ ] **Buttons:** Rot (`bg-stark`)
- [ ] **Text:** Dunkelgrau (`text-partners`)
- [ ] **Logo:** Rot mit weißem Icon
- [ ] **Nachrichten:** User-Nachrichten in Rot, Elli-Nachrichten in Weiß mit grauem Text

## 📊 Erwartete Antworten

### Für Firmenrecherche:
- Strukturierte Überschrift: "**Firmenrecherche - Ergebnisse**"
- Firmenliste mit Details (Branche, Standort, Website, etc.)
- Nächste Schritte als Handlungsempfehlungen

### Für Investorensuche:
- Strukturierte Überschrift: "**Investorensuche - Ergebnisse**"
- Investor-Profile mit Typ, Branchenfokus, Regionen
- Investitionsgröße in Mio. EUR
- Nächste Schritte

### Für allgemeine M&A-Fragen:
- Executive Summary
- Strukturierte Analyse mit Markdown
- Handlungsempfehlungen

## ⚠️ Bekannte Einschränkungen

1. **Dynamics 365 nicht konfiguriert:**
   - Investorensuche über CRM zeigt Fehlermeldung
   - Alternative wird vorgeschlagen

2. **Google Custom Search API:**
   - Wenn nicht konfiguriert, werden Demo-Daten verwendet
   - Für echte Recherche API-Keys benötigt

## 🔧 Server-Neustart (falls nötig)

Falls Änderungen nicht wirksam werden:

```bash
# Backend neu starten
cd server
npm run dev

# Frontend läuft bereits, sollte automatisch neu laden
```

## 📝 Feedback

Bitte testen Sie die Fragen im Frontend und geben Sie Feedback zu:
- Antwortqualität
- Formatierung
- Design
- Funktionalität

