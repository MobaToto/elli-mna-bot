# Orbis Datenbank Integration

## Übersicht

Diese Dokumentation beschreibt die Integration der **Bureau van Dijk (BvD) Orbis** Datenbank in Elli AI. Orbis ist eine professionelle Unternehmensdatenbank mit umfangreichen Informationen zu Unternehmen weltweit.

## Was ist Orbis?

Orbis ist eine kommerzielle Datenbank von Bureau van Dijk, die folgende Informationen bereitstellt:

- **Unternehmensdaten**: Name, Adresse, Website, Telefon, E-Mail
- **Finanzdaten**: Umsatz, Gewinn, Bilanzsumme, Eigenkapital
- **Eigentümerstruktur**: Ultimate Owner, Beteiligungsverhältnisse
- **Tochtergesellschaften**: Konzernstruktur und Verbindungen
- **Brancheninformationen**: NACE-Codes, Sektoren
- **Mitarbeiterzahlen**: Aktuelle und historische Daten

## API-Zugang

### Voraussetzungen

1. **Orbis-Lizenz**: Sie benötigen eine aktive Orbis-Lizenz von Bureau van Dijk
2. **API-Token**: Kontaktieren Sie BvD für einen API-Token:
   - E-Mail: info@bvdinfo.com
   - Oder wenden Sie sich an Ihren lokalen BvD-Ansprechpartner

### API-Dokumentation

Die vollständige API-Dokumentation finden Sie im Postman Workspace:
- **URL**: https://www.postman.com/orbisrest/orbis-rest-documentation-s-public-workspace
- **Collection**: Mannheimer & Swartling Orbis REST Documentation

## Konfiguration

### 1. API-Token erhalten

1. Kontaktieren Sie Bureau van Dijk
2. Beantragen Sie einen API-Token für Ihre Orbis-Lizenz
3. Notieren Sie sich den Token (wird im Header als `ApiToken` übergeben)

### 2. Konfiguration in Elli AI

**Option A: Über die Settings-UI**
1. Öffnen Sie Menü → Einstellungen
2. Wählen Sie "Orbis Datenbank verbinden"
3. Geben Sie Ihren API-Token ein
4. Optional: Base URL (falls abweichend vom Standard)
5. Klicken Sie auf "Speichern"
6. Testen Sie die Verbindung mit "Testen"

**Option B: Manuell in .env Datei**
```env
ORBIS_API_TOKEN=ihr-api-token-hier
ORBIS_BASE_URL=https://api.bvdinfo.com/v1  # Optional
```

## API-Endpunkte

### Verfügbare Funktionen

1. **Unternehmenssuche** (`searchCompanies`)
   - Suche nach Firmennamen, Land, Branche
   - Filterung nach Umsatz, Mitarbeiterzahl
   - Paginierung (bis zu 4.000 Datensätze pro Abfrage)

2. **Firmendetails** (`getCompanyDetails`)
   - Vollständige Unternehmensinformationen
   - Kontaktdaten, Beschreibung, Branche

3. **Finanzdaten** (`getCompanyFinancials`)
   - Bilanzdaten, Gewinn- und Verlustrechnung
   - Historische Daten (mehrere Jahre)

4. **Eigentümerstruktur** (`getOwnershipStructure`)
   - Ultimate Owner
   - Beteiligungsverhältnisse
   - Konzernstruktur

## Rate Limits

- Die Anzahl gleichzeitiger API-Aufrufe hängt von Ihrer Lizenz ab
- Bei Überschreitung erhalten Sie einen `401 Unauthorized` Fehler
- Für eine Erhöhung kontaktieren Sie Ihren BvD-Ansprechpartner

## Fehlerbehandlung

### Häufige Fehler

1. **401 Unauthorized**
   - Ungültiger oder abgelaufener API-Token
   - Rate Limit überschritten
   - Lösung: Token prüfen oder BvD kontaktieren

2. **400 Bad Request**
   - Ungültige Suchkriterien
   - Falsche Parameter
   - Lösung: API-Dokumentation prüfen

3. **404 Not Found**
   - Unternehmen nicht gefunden
   - Falsche Company ID
   - Lösung: Suchkriterien anpassen

## Integration in Elli AI

### Verwendung in der Anwendung

Die Orbis-Integration wird automatisch verwendet für:

1. **Firmenrecherche**: Erweiterte Unternehmensdaten aus Orbis
2. **Due Diligence**: Finanzdaten und Eigentümerstruktur
3. **Investorensuche**: Analyse von Portfolio-Unternehmen
4. **CRM-Anreicherung**: Import von Orbis-Daten ins Dynamics 365

### Beispiel-Abfragen

```
"Suche Unternehmen in der FinTech-Branche in Deutschland mit mehr als 50 Mitarbeitern"
"Zeige mir die Finanzdaten von [Firmenname]"
"Wer ist der Ultimate Owner von [Firmenname]?"
```

## Technische Details

### Service-Struktur

```
server/src/services/
  ├── orbisService.ts          # Haupt-Service
  ├── orbisServiceAdapter.ts   # Adapter für Interface
```

### Interface

```typescript
interface IOrbisService {
  initialize(config: OrbisConfig): Promise<boolean>
  testConnection(): Promise<boolean>
  searchCompanies(criteria: OrbisCompanySearchCriteria): Promise<OrbisCompany[]>
  getCompanyDetails(companyId: string): Promise<OrbisCompany | null>
  getCompanyFinancials(companyId: string, year?: number): Promise<any>
  getOwnershipStructure(companyId: string): Promise<any>
}
```

## Nächste Schritte

1. ✅ Service-Struktur erstellt
2. ✅ Konfiguration in Settings hinzugefügt
3. ⏳ API-Endpunkte an echte Orbis API anpassen (nach Erhalt der Dokumentation)
4. ⏳ Integration in Company Research Service
5. ⏳ Integration in Investor Research Service

## Support

Bei Fragen zur Orbis-Integration:
- **Bureau van Dijk**: info@bvdinfo.com
- **API-Dokumentation**: Postman Workspace (siehe oben)
- **Technischer Support**: Kontaktieren Sie Ihren lokalen BvD-Ansprechpartner

