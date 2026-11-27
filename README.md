# Folio Sonoro — Revista Musical Digital & Agregador Unificado

**Folio Sonoro** es una aplicación web full-stack de descubrimiento y escucha musical concebida con estética de **revista musical digital** (diseño editorial impreso llevado a la web), respaldada por un **backend agregador** que consulta múltiples APIs públicas en paralelo, elimina canciones duplicadas y selecciona automáticamente la mejor fuente disponible para cada obra.

---

## ¿Qué problema resuelve?

La información musical en internet está fragmentada: una plataforma tiene la carátula y un preview de 30 segundos, otra tiene el código ISRC y el año real de lanzamiento, otra ofrece las letras sincronizadas y otra aloja emisoras de radio en directo.

**Folio Sonoro** unifica esas fuentes en una sola respuesta limpia y coherente:
1. **Consulta en paralelo** a múltiples proveedores con timeout individual, reintentos con backoff exponencial, rate limiting por proveedor y *circuit breaker*.
2. **Normaliza** títulos y artistas (minúsculas, sin tildes, eliminando etiquetas como `remastered`, `feat.`, `live`, paréntesis y corchetes).
3. **Deduplica** resultados agrupando primero por código **ISRC** y, si falta, por **título + artista normalizados + duración (±3 s)**, fusionando todas las fuentes en un único objeto `Track`.
4. **Puntúa (`Scorer`)** cada fuente y cada pista con pesos configurables: audio completo con licencia legal > preview oficial > enlace externo; resolución de carátula; completitud de metadatos y fiabilidad histórica del proveedor.
5. **Protege claves y evita CORS**: el navegador solo se comunica con el backend propio, nunca directamente con APIs de terceros.

---

## Dirección Visual: Editorial (No-Spotify)

El frontend está diseñado siguiendo un sistema propio ([Design System Editorial](docs/design-system.md)) inspirado en revistas musicales y crítica cultural:
- **Tipografía con contraste**: *Libre Bodoni* (serif) para titulares, *Public Sans* para lectura e interfaz, e *IBM Plex Mono* para metadatos técnicos (`ISRC`, duración, proveedor, numeración `01, 02, 03`).
- **Paleta papel y tinta**: fondo crema/hueso (`#F7F3EB`) en modo claro, tinta nocturna (`#11100E`) en modo oscuro y un único color de acento rojo tinta (`#B8331C` / `#E25B41`).
- **Pantallas**:
  - **01 Portada**: pieza destacada asimétrica, buscador en el encabezado e índice temático.
  - **02 Resultados**: entradas editoriales con insignias de fuente y puntuación (sin tablas ni listas clonadas).
  - **Artículo de pista**: carátula grande con pie de foto, letra a doble columna, notas al margen con enlaces externos y agenda de conciertos.
  - **03 En el aire**: directorio de radio en vivo filtrable por país y género.
  - **04 Mi archivo**: colección personal persistida localmente en el navegador.
- **Reproductor propio**: franja inferior tipográfica con línea de progreso fina, controles minimalistas y motor `HTMLAudioElement` + `Web Audio API` (`GainNode` con rampas `setTargetAtTime` para evitar clics y precarga silenciosa de la siguiente pista).

---

## Arquitectura del Proyecto

```text
music_pruebas/
├─ backend/                  # API agregadora (Node.js + Fastify + TypeScript + Zod)
│  ├─ src/
│  │  ├─ cache/              # Caché en memoria con TTL + deduplicación in-flight
│  │  ├─ config/             # Validación estricta de variables de entorno (Zod)
│  │  ├─ core/               # normalizer, deduplicator, scorer, aggregator
│  │  ├─ providers/          # Un adaptador aislado por cada API externa
│  │  ├─ routes/             # /health, /search, /track/:id, /lyrics, /radio, /events, /links/:id
│  │  └─ types/              # Modelo unificado Track y contratos compartidos
│  └─ tests/                 # Tests unitarios con Vitest
├─ frontend/                 # SPA Editorial (React + Vite + Tailwind CSS + TypeScript)
│  └─ src/
│     ├─ components/         # EditorialHeader, EditorialPlayer, TrackEntry
│     ├─ pages/              # TrackArticlePage, RadioPage, ArchivePage
│     ├─ services/           # Cliente HTTP hacia /api
│     └─ state/              # PlayerContext y motor Web Audio (audioEngine.ts)
├─ docs/
│  └─ design-system.md       # Tokens, contraste WCAG AA y justificación editorial
└─ .env.example              # Plantilla de configuración y claves opcionales
```

---

## Proveedores Integrados

### Sin clave API (activos por defecto)
- **Deezer**: carátulas HD y previews oficiales de 30 s.
- **MusicBrainz**: metadatos canónicos, códigos ISRC, año, etiquetas y eventos históricos.
- **LRCLIB**: letras sincronizadas (`.lrc`) y planas.
- **Radio Browser**: emisoras de radio en directo filtrables por género y país.
- **Songlink / Odesli**: enlaces cruzados a otras plataformas (con respaldo seguro si no está disponible).

### Opcionales con clave API (vía `.env`)
Si alguna clave falta, ese proveedor se desactiva automáticamente sin afectar al resto:
- **Jamendo** (`JAMENDO_CLIENT_ID`): pistas con audio completo bajo licencia Creative Commons.
- **Last.fm** (`LASTFM_API_KEY`): metadatos y enlaces adicionales.
- **Discogs** (`DISCOGS_TOKEN`): catálogo de lanzamientos, estilos y carátulas.
- **Genius** (`GENIUS_ACCESS_TOKEN`) y **Musixmatch** (`MUSIXMATCH_API_KEY`): respaldo de referencias de letras respetando estrictamente sus términos de uso (sin exponer letras completas no permitidas).
- **Bandsintown** (`BANDSINTOWN_APP_ID`): agenda de próximos conciertos por artista.

---

## Requisitos e Instalación

- **Node.js** 20+
- **npm** 10+

1. **Configurar entorno (opcional)**:
   ```bash
   cp .env.example .env
   ```
2. **Instalar dependencias**:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

---

## Ejecución en Desarrollo

Abre dos terminales en la raíz del proyecto:

```bash
# Terminal 1 — Backend (http://localhost:3001)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

Luego abre **http://localhost:5173** en tu navegador.

---

## Verificación y Build

```bash
# Backend: tipos, tests unitarios y compilación
cd backend
npm run typecheck
npm test
npm run build

# Frontend: verificación de tipos y bundle de producción
cd frontend
npm run build
```

---

## Endpoints del Backend

| Endpoint | Descripción |
| :--- | :--- |
| `GET /health` | Estado del servidor, estadísticas de caché y estado de cada proveedor |
| `GET /search?q=&limit=` | Búsqueda paralela unificada, normalizada, deduplicada y puntuada |
| `GET /track/:id` | Detalle de una pista unificada por su ID interno |
| `GET /lyrics?track=&artist=` | Letra de la pista (LRCLIB primero; respaldo respetando licencias) |
| `GET /radio?genre=&country=` | Emisoras en directo vía Radio Browser |
| `GET /events?artist=` | Conciertos del artista (Bandsintown o MusicBrainz Events) |
| `GET /links/:id?url=` | Enlaces a otras plataformas vía Songlink/Odesli |
