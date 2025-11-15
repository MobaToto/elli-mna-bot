import { Database, Globe, Brain, TrendingUp, Users, Building2 } from 'lucide-react'

interface PromptSuggestionsProps {
  onSuggestionClick: (prompt: string) => void
}

const suggestions = [
  {
    icon: <Database />,
    title: 'Investoren finden',
    description: 'Suche strategische Investoren für Zielunternehmen',
    prompt: 'Suche strategische Investoren für [Zielunternehmen] basierend auf unseren CRM-Daten',
    category: 'M&A Recherche',
  },
  {
    icon: <Globe />,
    title: 'Firmen recherchieren',
    description: 'Recherchiere Firmen und Kontakte im Web',
    prompt: 'Recherchiere Firmen im Bereich [Branche] mit Fokus auf [Kriterien]',
    category: 'Web Recherche',
  },
  {
    icon: <Building2 />,
    title: 'Zielunternehmen analysieren',
    description: 'Analysiere Zielunternehmen für M&A Transaktionen',
    prompt: 'Analysiere das Zielunternehmen [Firmenname] und identifiziere passende Investoren',
    category: 'M&A Analyse',
  },
  {
    icon: <Users />,
    title: 'Kontakte finden',
    description: 'Finde relevante Ansprechpartner für Zielunternehmen',
    prompt: 'Finde Kontakte und Entscheidungsträger für [Zielunternehmen]',
    category: 'Kontaktrecherche',
  },
  {
    icon: <TrendingUp />,
    title: 'Marktanalyse',
    description: 'Erstelle eine Marktanalyse für eine Branche',
    prompt: 'Erstelle eine Marktanalyse für die Branche [Branche]',
    category: 'Marktanalyse',
  },
  {
    icon: <Brain />,
    title: 'CRM anreichern',
    description: 'Importiere recherchierte Daten ins CRM',
    prompt: 'Bereite die recherchierten Daten für den CRM-Import vor',
    category: 'CRM Integration',
  },
]

export default function PromptSuggestions({ onSuggestionClick }: PromptSuggestionsProps) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold text-gray-700 text-center">
        Was möchten Sie tun?
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suggestions.map((suggestion, index) => (
          <button
            key={index}
            onClick={() => onSuggestionClick(suggestion.prompt)}
            className="prompt-suggestion text-left group"
          >
            <div className="flex items-start gap-4">
              <div className="p-3 bg-stark-50 rounded-xl text-stark group-hover:bg-stark-100 transition-all duration-200">
                {suggestion.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="font-semibold text-partners group-hover:text-stark transition-colors">
                    {suggestion.title}
                  </h4>
                  <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                    {suggestion.category}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-2">{suggestion.description}</p>
                <p className="text-xs text-gray-500 italic truncate">{suggestion.prompt}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

