import { X, Database, Globe, Brain, Settings as SettingsIcon, History } from 'lucide-react'
import { useState } from 'react'
import Settings from './Settings'

interface SidebarProps {
  isOpen: boolean
  onToggle: () => void
}

export default function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'prompts' | 'history' | 'settings'>('prompts')

  if (!isOpen) return null

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-800">Menü</h2>
        <button
          onClick={onToggle}
          className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Menü schließen"
        >
          <X className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('prompts')}
          className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'prompts'
              ? 'text-stark border-b-2 border-stark'
              : 'text-partners-600 hover:text-partners'
          }`}
        >
          <Brain className="w-4 h-4 inline mr-2" />
          Prompt-Vorschläge
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'history'
              ? 'text-stark border-b-2 border-stark'
              : 'text-partners-600 hover:text-partners'
          }`}
        >
          <History className="w-4 h-4 inline mr-2" />
          Verlauf
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
            activeTab === 'settings'
              ? 'text-stark border-b-2 border-stark'
              : 'text-partners-600 hover:text-partners'
          }`}
        >
          <SettingsIcon className="w-4 h-4 inline mr-2" />
          Einstellungen
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'prompts' && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">M&A Recherche</h3>
            <PromptSuggestion
              icon={<Database />}
              title="Investoren finden"
              description="Suche strategische Investoren für Zielunternehmen im CRM"
              prompt="Suche strategische Investoren für [Zielunternehmen] basierend auf unseren CRM-Daten"
            />
            <PromptSuggestion
              icon={<Globe />}
              title="Firmen recherchieren"
              description="Recherchiere Firmen und Kontakte im Web"
              prompt="Recherchiere Firmen im Bereich [Branche] mit Fokus auf [Kriterien]"
            />
            <PromptSuggestion
              icon={<Brain />}
              title="CRM anreichern"
              description="Neue Kontakte und Firmen ins CRM importieren"
              prompt="Analysiere die recherchierten Daten und bereite den CRM-Import vor"
            />
          </div>
        )}

        {activeTab === 'history' && (
          <div className="text-center text-gray-500 py-8">
            <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Noch keine Verlaufsdaten</p>
          </div>
        )}

        {activeTab === 'settings' && (
          <Settings />
        )}
      </div>
    </div>
  )
}

interface PromptSuggestionProps {
  icon: React.ReactNode
  title: string
  description: string
  prompt: string
}

function PromptSuggestion({ icon, title, description, prompt }: PromptSuggestionProps) {
  return (
    <div className="prompt-suggestion group">
      <div className="flex items-start gap-3">
        <div className="p-2 bg-stark-50 rounded-lg text-stark group-hover:bg-stark-100 transition-colors">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-medium text-gray-900 mb-1">{title}</h4>
          <p className="text-xs text-gray-600 mb-2">{description}</p>
          <p className="text-xs text-gray-500 italic">{prompt}</p>
        </div>
      </div>
    </div>
  )
}

interface ConnectionStatusProps {
  name: string
  status: 'connected' | 'ready' | 'disconnected'
}

function ConnectionStatus({ name, status }: ConnectionStatusProps) {
  const statusColors = {
    connected: 'bg-green-100 text-green-700',
    ready: 'bg-stark-100 text-stark-700',
    disconnected: 'bg-gray-100 text-gray-700',
  }

  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
      <span className="text-sm text-gray-700">{name}</span>
      <span className={`px-2 py-1 rounded text-xs font-medium ${statusColors[status]}`}>
        {status === 'connected' ? 'Verbunden' : status === 'ready' ? 'Bereit' : 'Getrennt'}
      </span>
    </div>
  )
}

