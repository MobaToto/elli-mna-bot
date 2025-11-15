/**
 * Specific Questions - Mittlere Spalte
 * 
 * Zeigt spezifische Fragen zu dem ausgewählten Haupt-Prompt
 */

import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import type { MainPrompt } from './MainPrompts'

interface SpecificQuestion {
  id: string
  question: string
  description?: string
}

// Fragen-Mapping für jeden Haupt-Prompt
const questionsByPrompt: Record<string, SpecificQuestion[]> = {
  investors: [
    {
      id: 'inv-1',
      question: 'Suche strategische Investoren für ein FinTech-Unternehmen mit 50-100 Mio. EUR Umsatz',
      description: 'Investorensuche basierend auf Branche und Größe',
    },
    {
      id: 'inv-2',
      question: 'Finde Investoren, die bereits in SaaS-Unternehmen investiert haben',
      description: 'Portfolio-basierte Suche',
    },
    {
      id: 'inv-3',
      question: 'Identifiziere strategische Investoren für ein Healthcare-Startup in Deutschland',
      description: 'Branchen- und geografische Filterung',
    },
    {
      id: 'inv-4',
      question: 'Welche Investoren passen zu einem B2B-Software-Unternehmen mit 20-50 Mitarbeitern?',
      description: 'Größen- und Geschäftsmodell-basierte Suche',
    },
  ],
  companies: [
    {
      id: 'comp-1',
      question: 'Recherchiere FinTech-Unternehmen in Deutschland mit mehr als 50 Mitarbeitern',
      description: 'Branchen- und Größenfilter',
    },
    {
      id: 'comp-2',
      question: 'Finde SaaS-Unternehmen im Bereich Projektmanagement',
      description: 'Spezifische Produktkategorie',
    },
    {
      id: 'comp-3',
      question: 'Suche Healthcare-Startups in der DACH-Region',
      description: 'Geografische und Branchenfilter',
    },
    {
      id: 'comp-4',
      question: 'Identifiziere E-Commerce-Unternehmen mit Fokus auf B2B',
      description: 'Geschäftsmodell-basierte Suche',
    },
  ],
  analysis: [
    {
      id: 'ana-1',
      question: 'Analysiere das Zielunternehmen "Beispiel GmbH" und identifiziere passende Investoren',
      description: 'Vollständige Unternehmensanalyse',
    },
    {
      id: 'ana-2',
      question: 'Erstelle eine Due Diligence Checkliste für ein Software-Unternehmen',
      description: 'Strukturierte Analysevorbereitung',
    },
    {
      id: 'ana-3',
      question: 'Bewerte die Synergie-Potenziale zwischen zwei Unternehmen',
      description: 'Strategische Bewertung',
    },
    {
      id: 'ana-4',
      question: 'Analysiere die Marktposition und Wettbewerbsfähigkeit',
      description: 'Marktanalyse',
    },
  ],
  contacts: [
    {
      id: 'cont-1',
      question: 'Finde Entscheidungsträger und Kontakte für "Beispiel GmbH"',
      description: 'Kontaktrecherche für Zielunternehmen',
    },
    {
      id: 'cont-2',
      question: 'Identifiziere C-Level Kontakte in FinTech-Unternehmen',
      description: 'Branchen- und Rollen-basierte Suche',
    },
    {
      id: 'cont-3',
      question: 'Finde Ansprechpartner für M&A-Transaktionen',
      description: 'Transaktions-spezifische Kontakte',
    },
  ],
  market: [
    {
      id: 'mkt-1',
      question: 'Erstelle eine Marktanalyse für die FinTech-Branche in Deutschland',
      description: 'Branchen- und geografische Analyse',
    },
    {
      id: 'mkt-2',
      question: 'Analysiere den SaaS-Markt in der DACH-Region',
      description: 'Marktgröße und Trends',
    },
    {
      id: 'mkt-3',
      question: 'Bewerte die M&A-Aktivitäten im Healthcare-Sektor',
      description: 'Transaktionsanalyse',
    },
  ],
  crm: [
    {
      id: 'crm-1',
      question: 'Bereite die recherchierten Daten für den CRM-Import vor',
      description: 'Datenvalidierung und -bereinigung',
    },
    {
      id: 'crm-2',
      question: 'Importiere Firmendaten aus Orbis ins Dynamics 365',
      description: 'Datenimport aus externer Quelle',
    },
    {
      id: 'crm-3',
      question: 'Bereinige Duplikate und validiere Kontaktdaten',
      description: 'Datenqualitätssicherung',
    },
  ],
}

interface SpecificQuestionsProps {
  selectedPrompt: MainPrompt | null
  onQuestionSelect: (question: string) => void
}

export default function SpecificQuestions({
  selectedPrompt,
  onQuestionSelect,
}: SpecificQuestionsProps) {
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null)

  const questions = selectedPrompt ? questionsByPrompt[selectedPrompt.id] || [] : []

  const handleQuestionClick = (question: SpecificQuestion) => {
    setSelectedQuestionId(question.id)
    onQuestionSelect(question.question)
  }

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-partners">Spezifische Fragen</h2>
        <p className="text-xs text-partners-600 mt-1">
          {selectedPrompt
            ? `Fragen zu: ${selectedPrompt.title}`
            : 'Wählen Sie einen Haupt-Prompt aus'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {!selectedPrompt ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <ChevronRight className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-sm text-partners-600">
              Wählen Sie einen Haupt-Prompt aus der linken Spalte
            </p>
          </div>
        ) : questions.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-sm text-partners-600">
              Keine spezifischen Fragen für diesen Prompt verfügbar
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((question) => (
              <button
                key={question.id}
                onClick={() => handleQuestionClick(question)}
                className={`w-full text-left p-4 rounded-xl border-2 transition-all duration-200 ${
                  selectedQuestionId === question.id
                    ? 'border-stark bg-stark-50 shadow-md'
                    : 'border-gray-200 bg-white hover:border-stark-200 hover:bg-stark-50/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center mt-0.5 transition-colors ${
                      selectedQuestionId === question.id
                        ? 'bg-stark text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-partners mb-1">
                      {question.question}
                    </p>
                    {question.description && (
                      <p className="text-xs text-partners-600">{question.description}</p>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

