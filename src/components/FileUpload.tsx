/**
 * File Upload Component
 * 
 * Komponente zum Hochladen von Logo und Banner
 */

import { useState, useRef } from 'react'
import { X, CheckCircle2, Loader2, Image as ImageIcon } from 'lucide-react'

interface FileUploadProps {
  type: 'logo' | 'banner'
  currentFile?: string
  onUploadSuccess?: (filePath: string) => void
  onDelete?: () => void
}

export default function FileUpload({ type, currentFile, onUploadSuccess, onDelete }: FileUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState<string | null>(currentFile || null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validiere Dateityp
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/gif', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      setError('Nur Bilddateien sind erlaubt (JPEG, PNG, SVG, GIF, WebP)')
      return
    }

    // Validiere Dateigröße (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('Datei ist zu groß. Maximale Größe: 5MB')
      return
    }

    // Erstelle Preview
    const reader = new FileReader()
    reader.onload = (e) => {
      setPreview(e.target?.result as string)
    }
    reader.readAsDataURL(file)

    // Prüfe Bildabmessungen (nur für Rasterbilder, nicht SVG)
    // Dies blockiert nicht den Upload, gibt aber Warnungen
    if (file.type !== 'image/svg+xml') {
      try {
        await checkImageDimensions(file)
      } catch (error: any) {
        // Wenn es ein Fehler ist (nicht nur Warnung), blockiere den Upload
        if (error.message.includes('zu klein') || error.message.includes('nicht optimal')) {
          return // Upload wird blockiert
        }
        // Andere Fehler werden ignoriert (z.B. Bild konnte nicht geladen werden)
        console.warn('Bildvalidierung fehlgeschlagen:', error.message)
      }
    }

    // Upload
    await uploadFile(file)
  }

  const checkImageDimensions = (file: File): Promise<void> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const reader = new FileReader()

      reader.onload = (e) => {
        img.onload = () => {
          const width = img.width
          const height = img.height

          if (type === 'logo') {
            // Logo: Empfohlen quadratisch, mindestens 200x200px
            if (width < 200 || height < 200) {
              setError(
                `Logo ist zu klein. Empfohlen: Mindestens 200x200px (aktuell: ${width}x${height}px). Das Logo wird im Header auf 40px Höhe skaliert.`
              )
              reject(new Error('Logo zu klein'))
              return
            }
            // Warnung wenn nicht quadratisch
            const aspectRatio = width / height
            if (aspectRatio < 0.8 || aspectRatio > 1.2) {
              console.warn(
                `Logo ist nicht quadratisch (${width}x${height}px). Quadratische Logos sehen im Header am besten aus.`
              )
            }
          } else if (type === 'banner') {
            // Banner: Empfohlen 1200x80px (15:1 Seitenverhältnis)
            const aspectRatio = width / height

            if (height < 60 || height > 120) {
              setError(
                `Banner-Höhe ist nicht optimal. Empfohlen: 60-120px Höhe (aktuell: ${height}px). Das Banner wird im Header auf 80px Höhe skaliert.`
              )
              reject(new Error('Banner-Höhe nicht optimal'))
              return
            }

            if (width < 800) {
              setError(
                `Banner-Breite ist zu klein. Empfohlen: Mindestens 1200px Breite (aktuell: ${width}px) für beste Qualität auf großen Bildschirmen.`
              )
              reject(new Error('Banner-Breite zu klein'))
              return
            }

            // Warnung wenn Seitenverhältnis nicht optimal
            if (aspectRatio < 10 || aspectRatio > 20) {
              console.warn(
                `Banner-Seitenverhältnis ist nicht optimal (${width}x${height}px, Verhältnis: ${aspectRatio.toFixed(1)}:1). Empfohlen: 15:1 (z.B. 1200x80px).`
              )
            }
          }

          resolve()
        }

        img.onerror = () => {
          reject(new Error('Fehler beim Laden des Bildes'))
        }

        img.src = e.target?.result as string
      }

      reader.onerror = () => {
        reject(new Error('Fehler beim Lesen der Datei'))
      }

      reader.readAsDataURL(file)
    })
  }

  const uploadFile = async (file: File) => {
    try {
      setUploading(true)
      setError(null)

      const formData = new FormData()
      formData.append(type, file)

      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/upload/${type}`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (data.success) {
        // Aktualisiere Preview mit neuem Pfad
        setPreview(data.path)
        if (onUploadSuccess) {
          onUploadSuccess(data.path)
        }
        // Seite neu laden, um Banner/Logo zu aktualisieren
        setTimeout(() => {
          window.location.reload()
        }, 1000)
      } else {
        setError(data.error || 'Fehler beim Hochladen')
      }
    } catch (error: any) {
      setError(error.message || 'Fehler beim Hochladen der Datei')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm(`Möchten Sie das ${type === 'logo' ? 'Logo' : 'Banner'} wirklich löschen?`)) {
      return
    }

    try {
      const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api'
      const response = await fetch(`${apiBaseUrl}/upload/${type}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (data.success) {
        setPreview(null)
        if (onDelete) {
          onDelete()
        }
        // Seite neu laden
        setTimeout(() => {
          window.location.reload()
        }, 500)
      } else {
        setError(data.error || 'Fehler beim Löschen')
      }
    } catch (error: any) {
      setError(error.message || 'Fehler beim Löschen der Datei')
    }
  }

  const handleClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-partners mb-2">
          {type === 'logo' ? 'Logo' : 'Banner'} <span className="text-stark">*</span>
        </label>

        {/* Preview */}
        {preview && (
          <div className="relative mb-4">
            <div className="relative inline-block">
              <img
                src={preview}
                alt={`${type === 'logo' ? 'Logo' : 'Banner'} Preview`}
                className={`${
                  type === 'logo' ? 'max-h-20' : 'max-h-32 w-full'
                } object-contain border border-gray-200 rounded-lg p-2 bg-gray-50`}
              />
              <button
                onClick={handleDelete}
                className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                aria-label="Löschen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Upload Area */}
        <div
          onClick={handleClick}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            uploading
              ? 'border-stark bg-stark-50'
              : preview
              ? 'border-gray-300 hover:border-stark'
              : 'border-gray-300 hover:border-stark bg-gray-50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-stark animate-spin" />
              <p className="text-sm text-partners">Wird hochgeladen...</p>
            </div>
          ) : preview ? (
            <div className="flex flex-col items-center gap-2">
              <CheckCircle2 className="w-8 h-8 text-green-500" />
              <p className="text-sm text-partners">
                {type === 'logo' ? 'Logo' : 'Banner'} hochgeladen
              </p>
              <p className="text-xs text-partners-600">Klicken Sie, um zu ändern</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <ImageIcon className="w-8 h-8 text-partners-400" />
              <p className="text-sm text-partners font-medium">
                Klicken Sie, um {type === 'logo' ? 'ein Logo' : 'ein Banner'} hochzuladen
              </p>
              <p className="text-xs text-partners-600">
                SVG, PNG, JPG (max. 5MB)
              </p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-xs font-semibold text-blue-900 mb-2">
            <strong>Empfohlene Spezifikationen:</strong>
          </p>
          {type === 'logo' ? (
            <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
              <li><strong>Format:</strong> SVG (empfohlen) oder PNG mit transparentem Hintergrund</li>
              <li><strong>Abmessungen:</strong> Mindestens 200x200px, idealerweise quadratisch (1:1)</li>
              <li><strong>Anzeige:</strong> Wird im Header auf 40px Höhe skaliert (Breite proportional)</li>
              <li><strong>Dateigröße:</strong> Max. 5MB</li>
            </ul>
          ) : (
            <ul className="text-xs text-blue-800 space-y-1 list-disc list-inside">
              <li><strong>Format:</strong> SVG (empfohlen) oder PNG, JPG</li>
              <li><strong>Abmessungen:</strong> Ideal 1200x80px (15:1 Seitenverhältnis)</li>
              <li><strong>Höhe:</strong> 60-120px (wird im Header auf 80px Höhe skaliert)</li>
              <li><strong>Breite:</strong> Mindestens 800px, empfohlen 1200px+ für große Bildschirme</li>
              <li><strong>Anzeige:</strong> Banner wird mit object-cover zentriert angezeigt</li>
              <li><strong>Dateigröße:</strong> Max. 5MB</li>
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

