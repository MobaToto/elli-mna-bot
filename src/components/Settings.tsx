/**
 * Settings Component
 * 
 * Schritt-für-Schritt Installationsroutine für externe Anbindungen
 */

import { useState, useEffect } from 'react'
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Key,
  Database,
  Search,
  ChevronRight,
  Info,
  ExternalLink,
  Image,
  Building2,
} from 'lucide-react'
import { apiService } from '../services/api'
import FileUpload from './FileUpload'

interface ConnectionStatus {
  openai: {
    configured: boolean
    model: string
  }
  dynamics365: {
    configured: boolean
    hasEnvironmentUrl: boolean
    hasClientId: boolean
    hasClientSecret: boolean
    hasTenantId: boolean
  }
  googleSearch: {
    configured: boolean
    hasApiKey: boolean
    hasSearchEngineId: boolean
  }
  orbis: {
    configured: boolean
    hasApiToken: boolean
    hasBaseUrl: boolean
  }
}

interface Step {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  component: React.ReactNode
  completed: boolean
  required: boolean
}

export default function Settings() {
  const [status, setStatus] = useState<ConnectionStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeStep, setActiveStep] = useState<string | null>(null)
  const [testing, setTesting] = useState<string | null>(null)

  useEffect(() => {
    loadStatus()
  }, [])

  const loadStatus = async () => {
    try {
      setLoading(true)
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/settings/status`)
      const data = await response.json()
      setStatus(data)
    } catch (error) {
      console.error('Fehler beim Laden des Status:', error)
    } finally {
      setLoading(false)
    }
  }

  const testConnection = async (type: string) => {
    try {
      setTesting(type)
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/settings/test/${type}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await response.json()
      
      if (data.success) {
        alert('✅ Verbindung erfolgreich getestet!')
      } else {
        // Detaillierte Fehlermeldung anzeigen
        let errorMsg = `❌ ${data.message || 'Fehler beim Testen'}\n\n`
        if (data.details && Array.isArray(data.details)) {
          errorMsg += data.details.join('\n')
        }
        if (data.apiError) {
          errorMsg += `\n\nAPI-Fehler: ${data.apiError}`
        }
        alert(errorMsg)
      }
    } catch (error: any) {
      alert(`❌ Fehler beim Testen: ${error.message}`)
    } finally {
      setTesting(null)
      await loadStatus()
    }
  }

  const steps: Step[] = [
    {
      id: 'branding',
      title: 'Logo & Banner hochladen',
      description: 'Laden Sie Ihr Logo und Banner für alle Seiten hoch',
      icon: <Image className="w-5 h-5" />,
      component: <BrandingStep />,
      completed: false, // Wird dynamisch geprüft
      required: false,
    },
    {
      id: 'openai',
      title: 'OpenAI API konfigurieren',
      description: 'Erforderlich für AI-Antworten und Analysen',
      icon: <Key className="w-5 h-5" />,
      component: <OpenAIStep onSave={loadStatus} />,
      completed: status?.openai.configured || false,
      required: true,
    },
    {
      id: 'dynamics365',
      title: 'Microsoft Dynamics 365 verbinden',
      description: 'Für Investorensuche und CRM-Integration',
      icon: <Database className="w-5 h-5" />,
      component: <Dynamics365Step onSave={loadStatus} />,
      completed: status?.dynamics365.configured || false,
      required: false,
    },
    {
      id: 'google-search',
      title: 'Google Custom Search einrichten',
      description: 'Für erweiterte Firmenrecherche im Web',
      icon: <Search className="w-5 h-5" />,
      component: <GoogleSearchStep onSave={loadStatus} />,
      completed: status?.googleSearch.configured || false,
      required: false,
    },
    {
      id: 'orbis',
      title: 'Orbis Datenbank verbinden',
      description: 'Für professionelle Unternehmensdaten und Finanzinformationen',
      icon: <Building2 className="w-5 h-5" />,
      component: <OrbisStep onSave={loadStatus} />,
      completed: status?.orbis.configured || false,
      required: false,
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-stark" />
      </div>
    )
  }

  const completedSteps = steps.filter((s) => s.completed).length
  const progress = (completedSteps / steps.length) * 100

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-partners mb-2">Installationsroutine</h2>
        <p className="text-sm text-partners-600">
          Konfigurieren Sie die externen Anbindungen Schritt für Schritt
        </p>
      </div>

      {/* Progress Bar */}
      <div className="bg-gray-100 rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-partners">
            Fortschritt: {completedSteps} von {steps.length} Schritten
          </span>
          <span className="text-sm text-partners-600">{Math.round(progress)}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-stark h-2 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Steps */}
      <div className="space-y-4">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={`border rounded-xl p-4 transition-all ${
              step.completed
                ? 'border-green-200 bg-green-50'
                : activeStep === step.id
                ? 'border-stark bg-stark-50'
                : 'border-gray-200 bg-white'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4 flex-1">
                <div
                  className={`p-2 rounded-lg ${
                    step.completed
                      ? 'bg-green-100 text-green-700'
                      : 'bg-stark-50 text-stark'
                  }`}
                >
                  {step.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-partners">{step.title}</h3>
                    {step.required && (
                      <span className="text-xs px-2 py-0.5 bg-stark-100 text-stark-700 rounded-full">
                        Erforderlich
                      </span>
                    )}
                    {step.completed && (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    )}
                  </div>
                  <p className="text-sm text-partners-600 mb-3">{step.description}</p>

                  {activeStep === step.id && (
                    <div className="mt-4 border-t border-gray-200 pt-4">
                      {step.component}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {step.completed && step.id !== 'branding' && (
                  <button
                    onClick={() => testConnection(step.id)}
                    disabled={testing === step.id}
                    className="px-3 py-1.5 text-xs font-medium text-stark-700 bg-stark-50 hover:bg-stark-100 rounded-lg transition-colors disabled:opacity-50"
                  >
                    {testing === step.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Testen'
                    )}
                  </button>
                )}
                <button
                  onClick={() =>
                    setActiveStep(activeStep === step.id ? null : step.id)
                  }
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronRight
                    className={`w-5 h-5 text-partners-600 transition-transform ${
                      activeStep === step.id ? 'rotate-90' : ''
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Hinweis</p>
            <p>
              Alle Konfigurationen werden lokal in der <code className="bg-blue-100 px-1 rounded">.env</code> Datei
              gespeichert. Für Produktionsumgebungen sollten Sie einen sicheren Secrets-Manager verwenden.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Step Components
// ============================================================================

function BrandingStep() {
  const [logoPath, setLogoPath] = useState<string | null>(null)
  const [bannerPath, setBannerPath] = useState<string | null>(null)

  useEffect(() => {
    // Prüfe, ob Logo und Banner existieren
    const checkFiles = async () => {
      const possibleLogoPaths = [
        '/assets/logo.svg',
        '/assets/logo.png',
        '/assets/logo.jpg',
        '/assets/logo.jpeg',
        '/assets/logo-compact.svg',
        '/assets/logo-full.svg',
      ]
      const possibleBannerPaths = [
        '/assets/banner.svg',
        '/assets/banner.png',
        '/assets/banner.jpg',
        '/assets/banner.jpeg',
        '/assets/banner.gif',
        '/assets/banner.webp',
      ]

      for (const path of possibleLogoPaths) {
        try {
          const response = await fetch(path, { 
            method: 'HEAD',
            cache: 'no-cache'
          })
          if (response.ok && response.status === 200) {
            setLogoPath(path)
            console.log('Logo in Settings gefunden:', path)
            break
          }
        } catch (error) {
          console.debug('Logo nicht gefunden:', path)
          continue
        }
      }

      for (const path of possibleBannerPaths) {
        try {
          const response = await fetch(path, { 
            method: 'HEAD',
            cache: 'no-cache'
          })
          if (response.ok && response.status === 200) {
            setBannerPath(path)
            console.log('Banner in Settings gefunden:', path)
            break
          }
        } catch (error) {
          console.debug('Banner nicht gefunden:', path)
          continue
        }
      }
    }

    checkFiles()
  }, [])

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <p className="text-sm font-medium text-blue-900 mb-2">📋 Informationen:</p>
        <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
          <li>Laden Sie Ihr Logo und Banner hoch, um die Anwendung zu personalisieren</li>
          <li>Logo und Banner werden auf allen Seiten verwendet</li>
          <li>Unterstützte Formate: SVG, PNG, JPG, GIF, WebP (max. 5MB)</li>
          <li>Nach dem Upload wird die Seite automatisch aktualisiert</li>
        </ul>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-sm font-semibold text-partners mb-3">Logo</h4>
          <FileUpload
            type="logo"
            currentFile={logoPath || undefined}
            onUploadSuccess={(path) => setLogoPath(path)}
            onDelete={() => setLogoPath(null)}
          />
        </div>

        <div>
          <h4 className="text-sm font-semibold text-partners mb-3">Banner</h4>
          <FileUpload
            type="banner"
            currentFile={bannerPath || undefined}
            onUploadSuccess={(path) => setBannerPath(path)}
            onDelete={() => setBannerPath(null)}
          />
        </div>
      </div>
    </div>
  )
}

function OpenAIStep({ onSave }: { onSave: () => void }) {
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('gpt-4o')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    if (!apiKey.trim()) {
      setError('API-Key ist erforderlich')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/settings/openai`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, model }),
      })

      const data = await response.json()

      if (data.success) {
        alert('✅ OpenAI Konfiguration erfolgreich gespeichert!')
        setApiKey('')
        onSave()
      } else {
        setError(data.error || 'Fehler beim Speichern')
      }
    } catch (error: any) {
      setError(error.message || 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          OpenAI API-Key <span className="text-stark">*</span>
        </label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="sk-..."
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-2">
          <p className="text-xs text-blue-800">
            <strong>Anleitung:</strong>{' '}
            <a
              href="https://platform.openai.com/api-keys"
              target="_blank"
              rel="noopener noreferrer"
              className="text-stark hover:underline inline-flex items-center gap-1"
            >
              Öffnen Sie platform.openai.com/api-keys
              <ExternalLink className="w-3 h-3" />
            </a>
            {' '}und erstellen Sie einen neuen API-Key. Kopieren Sie den Key (beginnt mit "sk-") und fügen Sie ihn oben ein.
          </p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">Modell</label>
        <select
          value={model}
          onChange={(e) => setModel(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        >
          <option value="gpt-4o">GPT-4o</option>
          <option value="gpt-4-turbo">GPT-4 Turbo</option>
          <option value="gpt-4">GPT-4</option>
          <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
        </select>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving || !apiKey.trim()}
        className="w-full px-4 py-2 bg-stark text-white rounded-lg hover:bg-stark-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Speichern...
          </span>
        ) : (
          'Speichern'
        )}
      </button>
    </div>
  )
}

function Dynamics365Step({ onSave }: { onSave: () => void }) {
  const [environmentUrl, setEnvironmentUrl] = useState('')
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [tenantId, setTenantId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    if (!environmentUrl || !clientId || !clientSecret || !tenantId) {
      setError('Alle Felder sind erforderlich')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/settings/dynamics365`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environmentUrl,
          clientId,
          clientSecret,
          tenantId,
        }),
      })

      const data = await response.json()

      if (data.success) {
        alert('✅ Dynamics 365 Konfiguration erfolgreich gespeichert!')
        setEnvironmentUrl('')
        setClientId('')
        setClientSecret('')
        setTenantId('')
        onSave()
      } else {
        setError(data.error || 'Fehler beim Speichern')
      }
    } catch (error: any) {
      setError(error.message || 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <p className="text-sm font-medium text-blue-900 mb-2">📋 Schritt-für-Schritt Anleitung:</p>
        <ol className="text-xs text-blue-800 space-y-1 list-decimal list-inside">
          <li>Öffnen Sie das <a href="https://portal.azure.com" target="_blank" rel="noopener noreferrer" className="text-stark hover:underline">Azure Portal</a></li>
          <li>Navigieren Sie zu "Azure Active Directory" → "App-Registrierungen"</li>
          <li>Erstellen Sie eine neue Registrierung (Name: z.B. "Elli AI")</li>
          <li>Notieren Sie die <strong>Application (Client) ID</strong> → Client ID</li>
          <li>Notieren Sie die <strong>Directory (Tenant) ID</strong> → Tenant ID</li>
          <li>Erstellen Sie unter "Zertifikate & Geheimnisse" ein neues Client-Geheimnis → Client Secret</li>
          <li>Fügen Sie unter "API-Berechtigungen" die Berechtigung "Dynamics CRM" hinzu</li>
          <li>Geben Sie die Werte unten ein und speichern Sie</li>
        </ol>
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          Environment URL <span className="text-stark">*</span>
        </label>
        <input
          type="text"
          value={environmentUrl}
          onChange={(e) => setEnvironmentUrl(e.target.value)}
          placeholder="https://yourorg.crm.dynamics.com"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          Client ID (Application ID) <span className="text-stark">*</span>
        </label>
        <input
          type="text"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          Client Secret <span className="text-stark">*</span>
        </label>
        <input
          type="password"
          value={clientSecret}
          onChange={(e) => setClientSecret(e.target.value)}
          placeholder="..."
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          Tenant ID (Directory ID) <span className="text-stark">*</span>
        </label>
        <input
          type="text"
          value={tenantId}
          onChange={(e) => setTenantId(e.target.value)}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving || !environmentUrl || !clientId || !clientSecret || !tenantId}
        className="w-full px-4 py-2 bg-stark text-white rounded-lg hover:bg-stark-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Speichern...
          </span>
        ) : (
          'Speichern'
        )}
      </button>
    </div>
  )
}

function GoogleSearchStep({ onSave }: { onSave: () => void }) {
  const [apiKey, setApiKey] = useState('')
  const [searchEngineId, setSearchEngineId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    if (!apiKey || !searchEngineId) {
      setError('API-Key und Search Engine ID sind erforderlich')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/settings/google-search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, searchEngineId }),
      })

      const data = await response.json()

      if (data.success) {
        alert('✅ Google Custom Search Konfiguration erfolgreich gespeichert!')
        setApiKey('')
        setSearchEngineId('')
        onSave()
      } else {
        setError(data.error || 'Fehler beim Speichern')
      }
    } catch (error: any) {
      setError(error.message || 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <p className="text-sm font-medium text-blue-900 mb-2">📋 Schritt-für-Schritt Anleitung:</p>
        <ol className="text-xs text-blue-800 space-y-1 list-decimal list-inside">
          <li>Öffnen Sie die <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="text-stark hover:underline">Google Cloud Console</a></li>
          <li>Erstellen Sie ein neues Projekt oder wählen Sie ein bestehendes</li>
          <li><strong>WICHTIG:</strong> Aktivieren Sie die <a href="https://console.cloud.google.com/apis/library/customsearch.googleapis.com" target="_blank" rel="noopener noreferrer" className="text-stark hover:underline font-semibold">Custom Search API</a> im API-Dashboard</li>
          <li>Erstellen Sie unter "Anmeldedaten" einen API-Schlüssel → API-Key</li>
          <li><strong>WICHTIG:</strong> Bearbeiten Sie den API-Key und fügen Sie unter "API-Einschränkungen" die "Custom Search API" hinzu (oder wählen Sie "Nicht einschränken")</li>
          <li>Öffnen Sie <a href="https://programmablesearchengine.google.com/" target="_blank" rel="noopener noreferrer" className="text-stark hover:underline">Google Programmable Search</a></li>
          <li>Erstellen Sie eine neue Suchmaschine (z.B. "Ganzes Web")</li>
          <li>Notieren Sie die <strong>Search Engine ID (CX)</strong> → Search Engine ID</li>
          <li><strong>WICHTIG:</strong> Stellen Sie sicher, dass API-Key und Search Engine ID zum gleichen Google Cloud Projekt gehören</li>
          <li>Geben Sie die Werte unten ein und speichern Sie</li>
        </ol>
        <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-xs text-yellow-800">
            <strong>⚠️ Bei 403-Fehler:</strong> Prüfen Sie, ob die Custom Search API aktiviert ist und der API-Key die richtigen Berechtigungen hat.
          </p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          API-Key <span className="text-stark">*</span>
        </label>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="AIza..."
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
        <p className="text-xs text-partners-600 mt-1">
          Erhalten Sie Ihren API-Key unter{' '}
          <a
            href="https://console.cloud.google.com/apis/credentials"
            target="_blank"
            rel="noopener noreferrer"
            className="text-stark hover:underline inline-flex items-center gap-1"
          >
            Google Cloud Console
            <ExternalLink className="w-3 h-3" />
          </a>
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          Search Engine ID (CX) <span className="text-stark">*</span>
        </label>
        <input
          type="text"
          value={searchEngineId}
          onChange={(e) => setSearchEngineId(e.target.value)}
          placeholder="xxxxxxxxxxxxxxxxxxxxxxxxx"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
        <p className="text-xs text-partners-600 mt-1">
          Erstellen Sie eine Custom Search Engine unter{' '}
          <a
            href="https://programmablesearchengine.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-stark hover:underline inline-flex items-center gap-1"
          >
            Google Programmable Search
            <ExternalLink className="w-3 h-3" />
          </a>
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving || !apiKey || !searchEngineId}
        className="w-full px-4 py-2 bg-stark text-white rounded-lg hover:bg-stark-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Speichern...
          </span>
        ) : (
          'Speichern'
        )}
      </button>
    </div>
  )
}

function OrbisStep({ onSave }: { onSave: () => void }) {
  const [apiToken, setApiToken] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSave = async () => {
    if (!apiToken.trim()) {
      setError('API-Token ist erforderlich')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/settings/orbis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiToken, baseUrl: baseUrl || undefined }),
      })

      const data = await response.json()

      if (data.success) {
        alert('✅ Orbis Konfiguration erfolgreich gespeichert!')
        setApiToken('')
        setBaseUrl('')
        onSave()
      } else {
        setError(data.error || 'Fehler beim Speichern')
      }
    } catch (error: any) {
      setError(error.message || 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
        <p className="text-sm font-medium text-blue-900 mb-2">📋 Schritt-für-Schritt Anleitung:</p>
        <ol className="text-xs text-blue-800 space-y-1 list-decimal list-inside">
          <li>Kontaktieren Sie Bureau van Dijk (BvD) für einen API-Token</li>
          <li>E-Mail: <a href="mailto:info@bvdinfo.com" className="text-stark hover:underline">info@bvdinfo.com</a> oder wenden Sie sich an Ihren lokalen BvD-Ansprechpartner</li>
          <li>Erhalten Sie Ihren <strong>API-Token</strong> von BvD</li>
          <li>Optional: Konfigurieren Sie eine benutzerdefinierte Base-URL (falls abweichend vom Standard)</li>
          <li>Geben Sie den API-Token unten ein und speichern Sie</li>
        </ol>
        <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-xs text-yellow-800">
            <strong>ℹ️ Hinweis:</strong> Die Orbis API-Dokumentation finden Sie im{' '}
            <a
              href="https://www.postman.com/orbisrest/orbis-rest-documentation-s-public-workspace"
              target="_blank"
              rel="noopener noreferrer"
              className="text-stark hover:underline font-semibold"
            >
              Postman Workspace
              <ExternalLink className="w-3 h-3 inline ml-1" />
            </a>
          </p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          API-Token <span className="text-stark">*</span>
        </label>
        <input
          type="password"
          value={apiToken}
          onChange={(e) => setApiToken(e.target.value)}
          placeholder="Ihr Orbis API-Token"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
        <p className="text-xs text-partners-600 mt-1">
          Erhalten Sie Ihren API-Token von Bureau van Dijk
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          Base URL (Optional)
        </label>
        <input
          type="text"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          placeholder="https://api.bvdinfo.com/v1"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-stark focus:border-transparent"
        />
        <p className="text-xs text-partners-600 mt-1">
          Standard-URL wird verwendet, falls leer gelassen
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <button
        onClick={handleSave}
        disabled={saving || !apiToken.trim()}
        className="w-full px-4 py-2 bg-stark text-white rounded-lg hover:bg-stark-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
      >
        {saving ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Speichern...
          </span>
        ) : (
          'Speichern'
        )}
      </button>
    </div>
  )
}
