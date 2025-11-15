/**
 * Main Prompts - Linke Spalte
 * 
 * Zeigt die Haupt-Prompt-Vorschläge, die immer sichtbar bleiben
 */

import { Database, Globe, Brain, TrendingUp, Users, Building2 } from 'lucide-react'

export interface MainPrompt {
  id: string
  icon: React.ReactNode
  title: string
  description: string
  category: string
}

const mainPrompts: MainPrompt[] = [
  {
    id: 'investors',
    icon: <Database className="w-5 h-5" />,
    title: 'Investoren finden',
    description: 'Suche strategische Investoren für Zielunternehmen',
    category: 'M&A Recherche',
  },
  {
    id: 'companies',
    icon: <Globe className="w-5 h-5" />,
    title: 'Firmen recherchieren',
    description: 'Recherchiere Firmen und Kontakte im Web',
    category: 'Web Recherche',
  },
  {
    id: 'analysis',
    icon: <Building2 className="w-5 h-5" />,
    title: 'Zielunternehmen analysieren',
    description: 'Analysiere Zielunternehmen für M&A Transaktionen',
    category: 'M&A Analyse',
  },
  {
    id: 'contacts',
    icon: <Users className="w-5 h-5" />,
    title: 'Kontakte finden',
    description: 'Finde relevante Ansprechpartner für Zielunternehmen',
    category: 'Kontaktrecherche',
  },
  {
    id: 'market',
    icon: <TrendingUp className="w-5 h-5" />,
    title: 'Marktanalyse',
    description: 'Erstelle eine Marktanalyse für eine Branche',
    category: 'Marktanalyse',
  },
  {
    id: 'crm',
    icon: <Brain className="w-5 h-5" />,
    title: 'CRM anreichern',
    description: 'Importiere recherchierte Daten ins CRM',
    category: 'CRM Integration',
  },
]

interface MainPromptsProps {
  selectedPromptId: string | null
  onPromptSelect: (promptId: string) => void
}

export default function MainPrompts({ selectedPromptId, onPromptSelect }: MainPromptsProps) {
  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-partners">Haupt-Prompts</h2>
        <p className="text-xs text-partners-600 mt-1">
          Wählen Sie einen Prompt aus
        </p>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {mainPrompts.map((prompt) => (
          <button
            key={prompt.id}
            onClick={() => onPromptSelect(prompt.id)}
            className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
              selectedPromptId === prompt.id
                ? 'border-stark bg-stark-50 shadow-md'
                : 'border-gray-200 bg-white hover:border-stark-200 hover:bg-stark-50/50'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-lg transition-colors ${
                  selectedPromptId === prompt.id
                    ? 'bg-stark text-white'
                    : 'bg-stark-50 text-stark'
                }`}
              >
                {prompt.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-partners text-sm">{prompt.title}</h3>
                  <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                    {prompt.category}
                  </span>
                </div>
                <p className="text-xs text-partners-600">{prompt.description}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}

export { mainPrompts }
export type { MainPrompt }

