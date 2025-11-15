# Assets Verzeichnis

Dieses Verzeichnis enthält statische Assets wie Logos, Banner und Bilder.

## Logo-Dateien

Bitte platzieren Sie Ihr Logo in diesem Verzeichnis mit einem der folgenden Namen:

- `logo.svg` (empfohlen für beste Qualität)
- `logo.png`
- `logo-compact.svg` (kompakte Version für Header)
- `elli-logo.svg`
- `elli-logo.png`

Die Header-Komponente sucht automatisch nach diesen Dateien und verwendet das erste gefundene Logo.

## Banner-Dateien

Für das Header-Banner:

- `banner.svg` (empfohlen)
- `banner.png`
- `header-banner.svg`
- `header-banner.png`

Das Banner wird automatisch im Header verwendet, wenn es vorhanden ist.

## Empfohlene Spezifikationen

### Logo
- **Format:** SVG (skalierbar) oder PNG mit transparentem Hintergrund
- **Größe:** Mindestens 200x200px für PNG
- **Aspect Ratio:** Quadratisch oder horizontal (z.B. 1:1 oder 4:1)
- **Höhe im Header:** Wird automatisch auf 40px (h-10) skaliert

### Banner
- **Format:** SVG (empfohlen) oder PNG
- **Größe:** Empfohlen 1200x80px oder ähnlich (Header-Höhe)
- **Aspect Ratio:** Horizontal, ca. 15:1
- **Höhe im Header:** Wird automatisch angepasst

## Verwendung

Nachdem Sie die Dateien in diesem Verzeichnis platziert haben, werden sie automatisch im Header angezeigt. Falls keine Dateien gefunden werden, wird das Standard-Design verwendet.
