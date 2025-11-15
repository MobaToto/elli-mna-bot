# Domain Model Layer

Der Domain Model Layer enthält die Kern-Entitäten und Value Objects des Elli AI Systems. Diese sind unabhängig von Datenzugriff und externen APIs.

## Struktur

```
domain/
├── valueObjects.ts      # Value Objects (Money, Address, IDs, Enums)
├── company.ts          # Company Entity
├── investor.ts         # Investor Entity
├── deal.ts             # Deal Entity
├── index.ts            # Public API
└── README.md           # Diese Datei
```

## Value Objects

### Money
Immutable Value Object für Geldbeträge mit Währung.

```typescript
import { Money } from './domain'

const revenue = new Money(50_000_000, 'EUR')
console.log(revenue.format()) // "50.000.000,00 €"
console.log(revenue.formatMillions()) // "50,0 Mio. EUR"

const total = revenue.add(new Money(10_000_000, 'EUR'))
```

### Address
Value Object für Adressen mit ISO 3166-1 alpha-2 Ländercodes.

```typescript
import { Address } from './domain'

const hq = new Address({
  street: 'Musterstraße 1',
  city: 'München',
  postalCode: '80331',
  country: 'DE',
})
console.log(hq.formatSingleLine()) // "Musterstraße 1, 80331 München, DE"
```

### Branded Types für IDs
Type-safe IDs für Type-Safety.

```typescript
import { CompanyId } from './domain'

const id = CompanyId.fromString('orbis-12345')
// id ist jetzt vom Typ CompanyId, nicht nur string
```

## Entities

### Company
Repräsentiert ein Unternehmen mit allen Attributen.

```typescript
import { Company, CompanyId, LegalForm, Sector } from './domain'

const company = new Company({
  id: CompanyId.fromString('orbis-12345'),
  legalName: 'Example GmbH',
  tradingName: 'Example',
  legalForm: LegalForm.GMBH,
  headquarters: new Address({
    city: 'München',
    country: 'DE',
  }),
  identifiers: {
    orbisId: 'orbis-12345',
    registrationNumber: 'HRB 12345',
    vatNumber: 'DE123456789',
  },
  businessModel: {
    products: ['Software'],
    services: ['Consulting'],
    targetCustomers: ['B2B'],
    valueProposition: 'Leading software solutions',
    geographies: ['DE', 'AT', 'CH'],
    primarySector: Sector.SOFTWARE,
  },
  financials: {
    revenue: 50_000_000,
    ebitda: 10_000_000,
    employees: 200,
    currency: 'EUR',
    period: { year: 2023, type: 'annual' },
  },
  sources: [],
})

// Business Logic
console.log(company.getDisplayName()) // "Example"
console.log(company.isPublicCompany()) // false
console.log(company.hasCompleteFinancials()) // true
console.log(company.getDataQualityScore()) // 0-100
```

### Investor
Repräsentiert einen Investor mit Mandat und Deal-Historie.

```typescript
import { Investor, InvestorId, InvestorType, Sector, InvestmentStage } from './domain'

const investor = new Investor({
  id: InvestorId.fromString('pitchbook-67890'),
  name: 'Example Capital',
  type: InvestorType.PRIVATE_EQUITY,
  mandate: {
    sectors: [Sector.SOFTWARE, Sector.FINTECH],
    geographies: ['DE', 'AT', 'CH'],
    ticketSize: {
      min: 10_000_000,
      max: 100_000_000,
      currency: 'EUR',
    },
    stages: [InvestmentStage.GROWTH, InvestmentStage.BUYOUT],
    typicalOwnership: { min: 51, max: 100 },
  },
  dealHistory: [], // Array von Deal-Objekten
  sources: [],
})

// Business Logic
console.log(investor.hasInvestedInSector(Sector.SOFTWARE)) // true
console.log(investor.getAverageDealSize()) // Money | null
console.log(investor.getRecentDeals(3)) // Deal[]
console.log(investor.isActive()) // boolean
```

### Deal
Repräsentiert eine M&A, PE oder VC Transaktion.

```typescript
import { Deal, DealId, DealType, Sector, InvestmentStage } from './domain'

const deal = new Deal({
  id: DealId.fromString('deal-11111'),
  type: DealType.PRIVATE_EQUITY,
  dealSize: {
    amount: 50_000_000,
    currency: 'EUR',
  },
  targetSector: Sector.SOFTWARE,
  targetCountry: 'DE',
  stage: InvestmentStage.BUYOUT,
  closeDate: new Date('2023-06-15'),
  parties: [
    { id: 'inv-1', name: 'Example Capital', role: 'investor' },
    { id: 'comp-1', name: 'Target GmbH', role: 'target' },
  ],
  sources: [],
})

// Business Logic
console.log(deal.getBuyer()) // DealParty | null
console.log(deal.isRecent(3)) // boolean
console.log(deal.getAgeInYears()) // number | null
```

## Enums

### Sector
Branchen-Kategorien für Unternehmen und Investoren.

```typescript
import { Sector, SectorHelper } from './domain'

const sector = Sector.SOFTWARE
console.log(SectorHelper.getDisplayName(sector)) // "Software"
console.log(SectorHelper.sectorsOverlap(Sector.SOFTWARE, Sector.AI_ML)) // true
```

### LegalForm
Rechtsformen für Unternehmen.

```typescript
import { LegalForm, LegalFormHelper } from './domain'

const form = LegalForm.GMBH
console.log(LegalFormHelper.isPublicCompany(form)) // false
```

### InvestmentStage
Investment-Stadien für Deals.

```typescript
import { InvestmentStage, InvestmentStageHelper } from './domain'

const stage = InvestmentStage.GROWTH
console.log(InvestmentStageHelper.getDisplayName(stage)) // "Growth"
console.log(InvestmentStageHelper.isLateStage(stage)) // true
```

## Validierung

Alle Entities und Value Objects verwenden Zod-Schemas für Runtime-Validierung:

```typescript
import { CompanySchema, Company } from './domain'
import { z } from 'zod'

// Validierung
const result = CompanySchema.safeParse(data)
if (result.success) {
  const company = new Company(result.data)
} else {
  console.error(result.error)
}
```

## Best Practices

1. **Immutability:** Alle Value Objects und Entities sind immutable
2. **Type Safety:** Verwende branded types für IDs
3. **Business Logic:** Geschäftslogik gehört in die Entities, nicht in Services
4. **Validation:** Verwende Zod-Schemas für Input-Validierung
5. **No Dependencies:** Domain Layer hat keine Abhängigkeiten zu anderen Layern

## Nächste Schritte

- [ ] Domain Services hinzufügen (CompanyMatchingService, FinancialAnalysisService)
- [ ] Repository Interfaces definieren
- [ ] Unit Tests für alle Entities
- [ ] Erweiterte Business Logic Methoden

