# Design System — Folio Sonoro (Revista Musical Digital)

Generado con `ui-ux-pro-max` (estilo base *Swiss Modernism 2.0* + tipografía editorial *Libre Bodoni / Public Sans*) y adaptado a dirección visual **Editorial Impresa**.

---

## 1. Principio Rector y Ruptura Deliberada con Spotify

Folio Sonoro **no es una aplicación de streaming ni un clon de reproductor**. Está concebido como una **revista musical digital** y archivo cultural:

| Aspecto | Patrón típico de Spotify (Evitado) | Decisión Editorial de Folio Sonoro |
| :--- | :--- | :--- |
| **Estructura** | Barra lateral oscura fija con "Tu biblioteca" y columnas de playlists | Cabecera tipográfica de revista con navegación horizontal (`01 Portada`, `02 Resultados`, `03 En el aire`, `04 Mi archivo`) y rejilla asimétrica de 12 columnas. |
| **Paleta** | Negro puro + verde neón (`#1DB954`) | Papel cálido hueso (`#F7F3EB`) en modo claro, tinta profunda (`#11100E`) en modo oscuro, y **un único acento rojo tinta** (`#C23B22` claro / `#E05A3F` oscuro). |
| **Tarjetas y listas** | Rejilla uniforme de tarjetas cuadradas con botón circular verde o tabla `# / Título / Álbum / Duración` | **Entradas editoriales** con numeración (`01`, `02`), titular en serif de alto contraste, nota de fuente, metadatos en monoespaciada y líneas divisorias finas (`1px`). |
| **Reproductor** | Barra inferior de 3 zonas con corazón verde y cola a la derecha | **Franja tipográfica delgada** fija en la parte inferior: línea de progreso superior de `2px`, título en serif, controles tipográficos (`REPRODUCIR`, `PAUSA`, `SIGUIENTE`) y sin iconografía copiada. |
| **Detalle de pista** | Modal o vista de álbum estándar | **Artículo de revista**: titular grande, carátula recortada con pie de foto y créditos, letra a doble columna, otras plataformas como *notas al margen* y conciertos como *agenda*. |

---

## 2. Sistema Tipográfico

- **Display / Titulares (`--font-serif`)**: `'Libre Bodoni', Georgia, serif` — alto contraste entre astas finas y gruesas para portadas, titulares de entrada y nombre de pista activa.
- **Interfaz / Lectura (`--font-sans`)**: `'Public Sans', system-ui, sans-serif` — neutra, legible, sin adornos.
- **Metadatos (`--font-mono`)**: `'IBM Plex Mono', monospace` — numeración de secciones (`01`, `02`), ISRC, duración (`03:42`), proveedor (`DEEZER · PREVIEW 30S`), año.

---

## 3. Tokens de Color (Contraste WCAG AA ≥ 4.5:1)

### Modo Claro (Papel Cálido)
- `--bg-paper`: `#F7F3EB` (fondo principal crema/hueso)
- `--bg-surface`: `#EFE9DD` (bloques destacados y cabeceras de sección)
- `--text-ink`: `#141311` (tinta principal, contraste > 14:1 sobre `#F7F3EB`)
- `--text-muted`: `#56524A` (metadatos y pies de foto, contraste > 6.3:1)
- `--border-hairline`: `#D4CCC0` (líneas divisorias de 1px)
- `--accent-ink`: `#B8331C` (rojo tinta / naranja quemado; contraste > 5.2:1 sobre `#F7F3EB`)

### Modo Oscuro (Tinta Nocturna)
- `--bg-paper`: `#11100E`
- `--bg-surface`: `#1B1916`
- `--text-ink`: `#F2ECE1` (contraste > 14:1)
- `--text-muted`: `#B2AA9C` (contraste > 7.1:1)
- `--border-hairline`: `#2F2B25`
- `--accent-ink`: `#E25B41` (contraste > 5.0:1 sobre `#11100E`)

---

## 4. Rejilla, Ritmo y Accesibilidad

- **Rejilla**: 12 columnas asimétricas en escritorio (`7 / 5` en portada y artículo), colapsando limpiamente a 1 columna mobile-first (`375px`, `768px`, `1024px`, `1440px`).
- **Movimiento**: transiciones sutiles (`180ms ease-out`) desactivadas automáticamente bajo `@media (prefers-reduced-motion: reduce)`.
- **Foco y Teclado**: `:focus-visible` de `2px solid var(--accent-ink)` con `outline-offset: 3px`, `aria-live="polite"` para cambios de pista y errores, roles semánticos (`banner`, `main`, `navigation`, `region`).
