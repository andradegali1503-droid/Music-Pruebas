# Folio Sonoro — Revista Musical Digital & Agregador Unificado

Aplicación web full-stack de música con **dirección visual editorial** (revista musical digital, sin patrones de streaming tipo Spotify) y **backend agregador** en Node.js + Fastify que consulta múltiples APIs públicas en paralelo, normaliza metadatos, elimina duplicados y selecciona la mejor fuente disponible para cada obra.

---

## Arquitectura

```
Navegador (React + Vite + Tailwind)
        │  (/api/* proxy en dev)
        ▼
Backend Agregador (Fastify + TypeScript + Zod)
  ├─ core/normalizer.ts     (minúsculas, sin tildes, limpieza de tags)
  ├─ core/deduplicator.ts   (agrupación por ISRC o título+artista+duración ±3s)
  ├─ core/scorer.ts         (audio completo > preview > enlace, HD, metadatos)
  ├─ core/aggregator.ts     (búsqueda paralela + ranking)
  ├─ cache/memoryCache.ts   (TTL configurable + in-flight deduplication)
  └─ providers/             (timeout propio, rate limit, backoff, circuit breaker)
        ├─ Sin clave: Deezer, MusicBrainz, LRCLIB, Radio Browser, Songlink/Odesli
        └─ Opcionales (.env): Jamendo, Last.fm, Discogs, Genius, Musixmatch, Bandsintown
```

> El navegador **nunca** llama directamente a las APIs externas; todo pasa por el backend para evitar CORS y proteger claves.

---

## Requisitos

- **Node.js** 20+ (probado con v24.18.0)
- **npm** 10+

---

## Instalación y Configuración

1. **Variables de entorno** (opcional si solo usas los proveedores sin clave):
   ```bash
   cp .env.example .env
   ```
   Edita `.env` si deseas activar **Jamendo** (`JAMENDO_CLIENT_ID` para audio completo Creative Commons), **Last.fm**, **Discogs**, **Genius**, **Musixmatch** o **Bandsintown**. Si una clave está vacía, ese proveedor se desactiva limpiamente sin afectar al resto.

2. **Instalar dependencias del backend**:
   ```bash
   cd backend
   npm install
   ```

3. **Instalar dependencias del frontend**:
   ```bash
   cd ../frontend
   npm install
   ```

---

## Ejecución en Desarrollo

Abre dos terminales en `music_pruebas/`:

**Terminal 1 — Backend (puerto 3001):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (puerto 5173):**
```bash
cd frontend
npm run dev
```

Abre `http://localhost:5173` en tu navegador.

---

## Scripts de Verificación y Build

### Backend
```bash
cd backend
npm run typecheck   # Verificación de tipos TypeScript
npm test            # Tests unitarios (normalizer, deduplicator, scorer)
npm run build       # Compilación a dist/
npm start           # Ejecución en producción
```

### Frontend
```bash
cd frontend
npm run build       # tsc -b + vite build
npm run preview     # Vista previa de producción
```

---

## Endpoints del Backend

| Método y Ruta | Descripción |
| :--- | :--- |
| `GET /health` | Estado del servidor, estadísticas de caché y circuit breakers de proveedores |
| `GET /search?q=&limit=` | Búsqueda paralela unificada, deduplicada y puntuada |
| `GET /track/:id` | Detalle de una pista agregada por ID interno |
| `GET /lyrics?track=&artist=` | Letra (LRCLIB primero; respaldo Musixmatch/Genius respetando términos) |
| `GET /radio?genre=&country=` | Emisoras en directo vía Radio Browser |
| `GET /events?artist=` | Agenda de conciertos (Bandsintown si hay clave, o MusicBrainz Events) |
| `GET /links/:id?url=` | Enlaces a otras plataformas vía Songlink/Odesli |

---

## Documentación Adicional

- [Design System Editorial](docs/design-system.md) — Tokens, tipografía, accesibilidad WCAG AA y justificación de diseño no-Spotify.
