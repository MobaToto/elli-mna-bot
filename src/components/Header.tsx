import { Menu, Sparkles, Settings } from 'lucide-react'
import { useState, useEffect } from 'react'

interface HeaderProps {
  onMenuClick: () => void
  logoPath?: string // Optional: Pfad zum Logo
  bannerPath?: string // Optional: Pfad zum Banner
}

export default function Header({ onMenuClick, logoPath, bannerPath }: HeaderProps) {
  const [bannerSrc, setBannerSrc] = useState<string | null>(bannerPath || null)
  const [showBanner, setShowBanner] = useState(false)
  const [logo, setLogo] = useState<string | null>(logoPath || null)

  // Prüfe asynchron, welche Banner-Dateien existieren
  useEffect(() => {
    const checkBannerFiles = async () => {
      // Wenn bannerPath explizit übergeben wurde, verwende diesen
      if (bannerPath) {
        setBannerSrc(bannerPath)
        setShowBanner(true)
        return
      }

      // Versuche verschiedene Banner-Pfade (Vite serviert /public direkt unter /)
      const possibleBannerPaths = [
        '/assets/banner.svg',
        '/assets/banner.png',
        '/assets/banner.jpg',
        '/assets/banner.jpeg',
        '/assets/banner.gif',
        '/assets/banner.webp',
        '/assets/header-banner.svg',
        '/assets/header-banner.png',
      ]

      // Prüfe asynchron, welche Datei existiert
      for (const path of possibleBannerPaths) {
        try {
          const response = await fetch(path, { method: 'HEAD' })
          if (response.ok) {
            setBannerSrc(path)
            setShowBanner(true)
            console.log('Banner gefunden:', path)
            return
          }
        } catch (error) {
          // Datei existiert nicht, versuche nächste
          continue
        }
      }

      // Kein Banner gefunden
      setShowBanner(false)
      console.log('Kein Banner gefunden')
    }

    checkBannerFiles()
  }, [bannerPath])

  // Prüfe asynchron, welche Logo-Dateien existieren
  useEffect(() => {
    const checkLogoFiles = async () => {
      // Wenn logoPath explizit übergeben wurde, verwende diesen
      if (logoPath) {
        setLogo(logoPath)
        console.log('Logo-Pfad übergeben:', logoPath)
        return
      }

      // Versuche verschiedene Logo-Pfade (hochgeladene Dateien haben Priorität)
      // Reihenfolge: PNG, JPG, SVG (PNG hat höchste Priorität für Uploads)
      const possiblePaths = [
        '/assets/logo.png',      // Hochgeladenes PNG (höchste Priorität)
        '/assets/logo.jpg',      // Hochgeladenes JPG
        '/assets/logo.jpeg',     // Hochgeladenes JPEG
        '/assets/logo.svg',      // Hochgeladenes SVG
        '/assets/logo.webp',     // Hochgeladenes WebP
        '/assets/logo-compact.svg', // Fallback: Kompakte Version
        '/assets/logo-full.svg',    // Fallback: Vollversion
        '/assets/elli-logo.svg',    // Fallback: Elli Logo SVG
        '/assets/elli-logo.png',    // Fallback: Elli Logo PNG
      ]

      // Prüfe asynchron, welche Datei existiert
      for (const path of possiblePaths) {
        try {
          const response = await fetch(path, { 
            method: 'HEAD',
            cache: 'no-cache' // Verhindere Caching-Probleme
          })
          if (response.ok && response.status === 200) {
            setLogo(path)
            console.log('✅ Logo gefunden und geladen:', path)
            return
          }
        } catch (error) {
          // Datei existiert nicht, versuche nächste
          console.debug('Logo nicht gefunden:', path)
          continue
        }
      }

      // Kein Logo gefunden
      console.warn('⚠️ Kein Logo gefunden in:', possiblePaths)
      setLogo(null)
    }

    checkLogoFiles()
    
    // Prüfe regelmäßig, ob ein neues Logo hochgeladen wurde (alle 2 Sekunden)
    const interval = setInterval(() => {
      checkLogoFiles()
    }, 2000)

    return () => clearInterval(interval)
  }, [logoPath])

  return (
    <header className="bg-white/80 backdrop-blur-lg border-b border-gray-200 shadow-sm">
      {showBanner && bannerSrc ? (
        // Banner-Modus: Banner mit fester Höhe für konsistente Darstellung
        <div className="relative w-full h-20 overflow-hidden">
          <img
            src={bannerSrc}
            alt="Elli Banner"
            className="w-full h-full object-cover object-center"
            style={{ objectPosition: 'center top' }}
            onError={(e) => {
              // Fallback auf Standard-Header wenn Banner nicht geladen werden kann
              console.error('Banner konnte nicht geladen werden:', bannerSrc)
              setShowBanner(false)
            }}
            onLoad={() => {
              console.log('Banner erfolgreich geladen:', bannerSrc)
            }}
          />
          {/* Overlay für Settings-Button und Status */}
          <div className="absolute inset-0 flex items-center justify-between px-6">
            <button
              onClick={onMenuClick}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors backdrop-blur-sm"
              aria-label="Einstellungen öffnen"
            >
              <Settings className="w-6 h-6 text-white drop-shadow-md" />
            </button>
            <div className="px-3 py-1 bg-green-100/90 backdrop-blur-sm text-green-700 rounded-full text-xs font-medium shadow-sm">
              Verbunden
            </div>
          </div>
        </div>
      ) : (
        // Standard-Modus: Logo + Text
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onMenuClick}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              aria-label="Einstellungen öffnen"
            >
              <Settings className="w-6 h-6 text-gray-700" />
            </button>
            <div className="flex items-center gap-3">
              {logo ? (
                <img
                  src={logo}
                  alt="Elli Logo"
                  className="h-14 w-auto object-contain max-w-[300px]"
                  style={{ 
                    maxHeight: '56px',
                    imageRendering: 'auto',
                  }}
                  onError={(e) => {
                    // Fallback auf Icon wenn Logo nicht geladen werden kann
                    console.error('❌ Logo konnte nicht geladen werden:', logo)
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                    setLogo(null) // Setze Logo auf null, damit Fallback angezeigt wird
                  }}
                  onLoad={() => {
                    console.log('✅ Logo erfolgreich in Header geladen:', logo)
                  }}
                />
              ) : (
                <>
                  <div className="w-10 h-10 bg-stark rounded-xl flex items-center justify-center shadow-lg">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-2xl font-semibold tracking-tight" style={{ fontFamily: "'Inter', 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
                      <span className="text-partners">Elli</span>
                    </h1>
                    <p className="text-xs text-partners-600 font-medium">AI Assistant für M&A</p>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
              Verbunden
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

