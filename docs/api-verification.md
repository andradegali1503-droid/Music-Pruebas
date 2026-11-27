# Verificación Real de APIs de Música

Fecha de pruebas en vivo: **2026-11-27** (peticiones HTTP reales desde el backend en Node.js).

## Tabla Resumen

| API | Estado | Clave | Tipo de audio | Límites | Licencia | Fecha de prueba | Notas |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Jamendo** | **Parcial** | Sí (`JAMENDO_CLIENT_ID`, gratis) | Completo (MP3) | ~35.000 req/mes (plan gratuito no comercial) | Creative Commons (por pista) | 2026-11-27 | Sin clave devuelve `code: 5` (`Invalid Client Id`). Con clave entrega MP3 completo legal. |
| **Internet Archive** | **OK** | No | Completo (MP3/OGG) | Uso justo; sin límite estricto publicado (3.4 s latencia observada) | Dominio público / Creative Commons | 2026-11-27 | `advancedsearch.php` + `metadata/<id>` + `download/<id>/<archivo>`. CORS `*`. |
| **ccMixter** | **OK** | No | Completo (MP3) | Uso justo (sin límite publicado; recomendado ≤1 req/s) | Creative Commons (`BY`, `BY-NC`) | 2026-11-27 | `https://ccmixter.org/api/query?f=json` devuelve `200` con `download_url` MP3 y `license_url`. |
| **Audius** | **OK** | No (solo `app_name`) | Completo (MP3 stream) | Uso justo sin clave | Abierto / Artistas independientes | 2026-11-27 | `https://api.audius.co` devuelve nodos discovery; `/v1/tracks/search` + `/v1/tracks/:id/stream` (`200 audio/mpeg`). |
| **Free Music Archive** | **Descartada** | — | — | — | — | 2026-11-27 | `/api/get/tracks.json` devuelve **HTTP 404**; la API pública clásica fue descontinuada. |
| **Musopen** | **Descartada** | — | — | — | — | 2026-11-27 | `/api/` devuelve **HTTP 403** (protección Cloudflare anti-bot); sin API pública abierta. |
| **Deezer** | **OK** | No (en búsqueda) | Preview 30 s (MP3) | ~50 req / 5 s por IP | Preview oficial Deezer | 2026-11-27 | `api.deezer.com/search` devuelve `200`, ISRC, carátulas hasta 1000 px y preview `200 audio/mpeg`. Sin CORS en API (pasa por backend). |
| **iTunes Search API** | **OK** | No | Preview 30 s (M4A/M4P) | ~20 req/min | Preview oficial Apple | 2026-11-27 | `itunes.apple.com/search` devuelve `200`, carátula 600 px y `previewUrl` (`200 audio/x-m4p`). CORS `*`. |
| **Napster API** | **Descartada** | Sí (`apikey`) | Preview 30 s | — | — | 2026-11-27 | `api.napster.com/v2.2/...` falla en conexión (`fetch failed`); API pública cerrada/inactiva. |
| **Radio Browser** | **OK** | No | Stream en directo | Uso justo; requiere `User-Agent` | Emisoras públicas | 2026-11-27 | `all.api.radio-browser.info/json/servers` descubre nodos activos (`de1`, `nl1`, etc.). CORS `*`. Se sondean streams `https://` para descartar caídos. |
| **SomaFM** | **OK** | No | Stream en directo (MP3/AAC) | Uso justo; requiere `User-Agent` | Emisoras independientes (no comercial) | 2026-11-27 | `api.somafm.com/channels.json` devuelve 51 canales (`200`), con playlists `.pls` hacia `https://ice*.somafm.com/*-128-mp3`. CORS `*`. |
| **MusicBrainz** | **Parcial** | No (exige `User-Agent`) | Solo enlace / metadatos | **1 req/s estricto** | CC0 / Metadatos abiertos | 2026-11-27 | CORS `*`. En hora punta puede devolver `503` puntual (mitigado con rate limit + backoff + circuit breaker). También provee `/ws/2/event/` para conciertos. |
| **Last.fm** | **Parcial** | Sí (`LASTFM_API_KEY`, gratis) | Solo enlace / metadatos | Uso razonable por clave | Términos Last.fm | 2026-11-27 | Sin clave devuelve `400` (`error: 6`). CORS `*`. Activa en `.env`. |
| **LRCLIB** | **OK** | No | Solo letras (sin audio) | Uso justo | Letras abiertas | 2026-11-27 | `lrclib.net/api/search` y `/api/get` devuelven `200` con `syncedLyrics` y `plainLyrics`. CORS `*`. |
| **Songlink / Odesli** | **Descartada** (acceso público) / **Parcial** | Sí (acceso público deprecado) | Solo enlaces | — | Términos Odesli | 2026-11-27 | Devuelve **HTTP 401** (`PUBLIC_API_ACCESS_DEPRECATED`). Se mantiene degradación segura si no hay clave. |
| **Cover Art Archive** | **OK** | No | Solo carátulas (sin audio) | Asociado a MBID de MusicBrainz | CC0 / Metadatos abiertos | 2026-11-27 | `coverartarchive.org/release/<mbid>` devuelve `200` con imágenes en alta resolución. CORS `*`. |
| **Bandsintown** | **Parcial** | Sí (`BANDSINTOWN_APP_ID` partner) | Eventos / conciertos | Requiere `app_id` autorizado | Términos Bandsintown | 2026-11-27 | Con `app_id=test` devuelve **HTTP 403** (denegación explícita). Alternativas viables verificadas: **MusicBrainz Events** (sin clave, `200 OK`) y **Ticketmaster Discovery** (clave gratis `5.000 req/día`, `401` sin clave). |
