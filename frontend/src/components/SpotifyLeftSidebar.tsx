import React, { useState } from 'react';
import {
  Clock,
  Compass,
  Flame,
  FolderPlus,
  Heart,
  Home,
  Library,
  Play,
  Plus,
  Radio,
} from 'lucide-react';
import { GENRE_LIST } from '../design-tokens/genreThemes';
import { usePlayer } from '../state/PlayerContext';
import type { ActiveView } from './EditorialHeader';

interface SpotifyLeftSidebarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onQuickSearch: (query: string) => void;
}

export const SpotifyLeftSidebar: React.FC<SpotifyLeftSidebarProps> = ({
  activeView,
  onNavigate,
  onQuickSearch,
}) => {
  const {
    favorites,
    recentlyPlayed,
    mostPlayedTracks,
    playlists,
    favoriteStations,
    createPlaylist,
    playTrack,
    playRadio,
    genreTheme,
    activeGenreId,
    setActiveGenreId,
  } = usePlayer();

  const [libFilter, setLibFilter] = useState<'all' | 'playlists' | 'radio'>('all');
  const [creating, setCreating] = useState(false);
  const [newPlName, setNewPlName] = useState('');

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlName.trim()) return;
    createPlaylist(newPlName.trim(), `Creada en ${genreTheme.label}`);
    setNewPlName('');
    setCreating(false);
  };

  return (
    <aside
      aria-label="Tu Biblioteca"
      className="hidden lg:flex flex-col w-[290px] xl:w-[320px] shrink-0 gap-2 select-none"
    >
      {/* Top Spotify Navigation Box (Inicio / Explorar / Radio FM) */}
      <div className="rounded-card bg-elevated border border-hairline/70 p-3 space-y-1">
        <button
          type="button"
          onClick={() => onNavigate('portada')}
          className={`w-full px-3.5 py-2.5 rounded-lg flex items-center gap-4 text-sm font-bold transition-colors cursor-pointer ${
            activeView === 'portada' ? 'text-ink bg-surface/90' : 'text-muted hover:text-ink'
          }`}
        >
          <Home
            className="w-5 h-5 shrink-0"
            style={activeView === 'portada' ? { color: genreTheme.accentHex } : undefined}
          />
          <span>Inicio</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('resultados')}
          className={`w-full px-3.5 py-2.5 rounded-lg flex items-center gap-4 text-sm font-bold transition-colors cursor-pointer ${
            activeView === 'resultados' ? 'text-ink bg-surface/90' : 'text-muted hover:text-ink'
          }`}
        >
          <Compass
            className="w-5 h-5 shrink-0"
            style={activeView === 'resultados' ? { color: genreTheme.accentHex } : undefined}
          />
          <span>Buscar y Explorar</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('radio')}
          className={`w-full px-3.5 py-2.5 rounded-lg flex items-center justify-between text-sm font-bold transition-colors cursor-pointer ${
            activeView === 'radio' ? 'text-ink bg-surface/90' : 'text-muted hover:text-ink'
          }`}
        >
          <div className="flex items-center gap-4">
            <Radio
              className="w-5 h-5 shrink-0"
              style={activeView === 'radio' ? { color: genreTheme.accentHex } : undefined}
            />
            <span>Radiofrecuencia FM</span>
          </div>
          <span
            style={{ color: genreTheme.accentHex }}
            className="font-mono text-[10px] font-bold"
          >
            {genreTheme.freqMhz}
          </span>
        </button>
      </div>

      {/* Bottom Spotify "Tu Biblioteca" Panel */}
      <div className="flex-1 rounded-card bg-elevated border border-hairline/70 p-3 flex flex-col min-h-[420px]">
        {/* Header: Tu biblioteca + Botón "+" Crear Playlist */}
        <div className="flex items-center justify-between px-2 py-1.5">
          <button
            type="button"
            onClick={() => onNavigate('archivo')}
            className="flex items-center gap-3 text-muted hover:text-ink font-bold text-sm transition-colors cursor-pointer"
          >
            <Library className="w-5 h-5" />
            <span>Tu biblioteca</span>
          </button>

          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            aria-label="Crear nueva playlist"
            className="w-8 h-8 rounded-full hover:bg-surface text-muted hover:text-ink flex items-center justify-center transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Inline Playlist Creator */}
        {creating && (
          <form onSubmit={handleQuickCreate} className="my-2 p-2.5 rounded-xl bg-surface space-y-2">
            <input
              type="text"
              value={newPlName}
              onChange={(e) => setNewPlName(e.target.value)}
              placeholder="Nombre de tu playlist…"
              className="w-full px-3 py-1.5 rounded-lg bg-elevated border border-hairline text-xs text-ink focus:outline-none"
            />
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="px-2.5 py-1 text-xs text-muted hover:text-ink cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                style={{ backgroundColor: genreTheme.accentHex, color: '#0f172a' }}
                className="px-3 py-1 rounded-full text-xs font-bold cursor-pointer"
              >
                Crear
              </button>
            </div>
          </form>
        )}

        {/* Filter Chips: Todo / Playlists / Emisoras */}
        <div className="flex items-center gap-1.5 px-1 py-2.5">
          {[
            { id: 'all', label: 'Todo' },
            { id: 'playlists', label: 'Playlists' },
            { id: 'radio', label: 'Radio FM' },
          ].map((f) => {
            const active = libFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setLibFilter(f.id as 'all' | 'playlists' | 'radio')}
                style={
                  active
                    ? { backgroundColor: genreTheme.accentHex, color: '#0f172a' }
                    : undefined
                }
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  active ? '' : 'bg-surface text-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Library Items (Liked Songs card, Recent, Most Played, User Playlists, Pinned Radio) */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-1 mt-1">
          {/* 1. Canciones que te gustan (Spotify Gradient Liked Songs Row) */}
          {(libFilter === 'all' || libFilter === 'playlists') && (
            <div
              onClick={() => onNavigate('archivo')}
              className="group p-2 rounded-xl hover:bg-surface/80 flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  style={{ backgroundImage: genreTheme.bgGradient }}
                  className="w-12 h-12 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm genre-smooth-bg"
                >
                  <Heart className="w-5 h-5 fill-current" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink truncate">
                    Canciones que te gustan
                  </div>
                  <div className="text-xs text-muted truncate">
                    Lista · {favorites.length} canciones
                  </div>
                </div>
              </div>
              {favorites.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void playTrack(favorites[0], favorites);
                  }}
                  aria-label="Reproducir favoritos"
                  style={{ backgroundColor: genreTheme.accentHex }}
                  className="w-8 h-8 rounded-full text-slate-950 opacity-0 group-hover:opacity-100 flex items-center justify-center shadow-md transition-opacity cursor-pointer shrink-0"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </button>
              )}
            </div>
          )}

          {/* 2. Escuchadas recientemente */}
          {(libFilter === 'all' || libFilter === 'playlists') && (
            <div
              onClick={() => onNavigate('archivo')}
              className="group p-2 rounded-xl hover:bg-surface/80 flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink truncate">
                    Escuchadas recientemente
                  </div>
                  <div className="text-xs text-muted truncate">
                    Historial · {recentlyPlayed.length} pistas
                  </div>
                </div>
              </div>
              {recentlyPlayed.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void playTrack(recentlyPlayed[0], recentlyPlayed);
                  }}
                  aria-label="Reproducir recientes"
                  style={{ backgroundColor: genreTheme.accentHex }}
                  className="w-8 h-8 rounded-full text-slate-950 opacity-0 group-hover:opacity-100 flex items-center justify-center shadow-md transition-opacity cursor-pointer shrink-0"
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </button>
              )}
            </div>
          )}

          {/* 3. Más escuchadas (Most Played) */}
          {(libFilter === 'all' || libFilter === 'playlists') && mostPlayedTracks.length > 0 && (
            <div
              onClick={() => onNavigate('archivo')}
              className="group p-2 rounded-xl hover:bg-surface/80 flex items-center justify-between gap-3 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                  <Flame className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ink truncate">
                    Más escuchadas
                  </div>
                  <div className="text-xs text-muted truncate">
                    Top personal · {mostPlayedTracks.length} pistas
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Playlists personalizadas del usuario */}
          {(libFilter === 'all' || libFilter === 'playlists') &&
            playlists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => onNavigate('archivo')}
                className="group p-2 rounded-xl hover:bg-surface/80 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <FolderPlus className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">{pl.name}</div>
                    <div className="text-xs text-muted truncate">
                      Playlist · {pl.tracks.length} canciones
                    </div>
                  </div>
                </div>
                {pl.tracks.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void playTrack(pl.tracks[0], pl.tracks);
                    }}
                    aria-label={`Reproducir ${pl.name}`}
                    style={{ backgroundColor: genreTheme.accentHex }}
                    className="w-8 h-8 rounded-full text-slate-950 opacity-0 group-hover:opacity-100 flex items-center justify-center shadow-md transition-opacity cursor-pointer shrink-0"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </button>
                )}
              </div>
            ))}

          {/* 5. Emisoras de Radio Fijadas */}
          {(libFilter === 'all' || libFilter === 'radio') &&
            favoriteStations.map((st) => (
              <div
                key={st.id}
                onClick={() => void playRadio(st)}
                className="group p-2 rounded-xl hover:bg-surface/80 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-surface border border-hairline flex items-center justify-center shrink-0">
                    <Radio className="w-5 h-5" style={{ color: genreTheme.accentHex }} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">{st.nombre}</div>
                    <div className="text-xs text-muted truncate">
                      Radio FM · {st.pais}
                    </div>
                  </div>
                </div>
              </div>
            ))}

          {/* 6. Explorador rápido por Género */}
          <div className="pt-3 mt-2 border-t border-hairline">
            <div className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
              Universos por Género
            </div>
            {GENRE_LIST.map((g) => {
              const active = activeGenreId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setActiveGenreId(g.id);
                    onQuickSearch(g.defaultQuery);
                  }}
                  className={`w-full p-2 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer ${
                    active ? 'bg-surface font-semibold text-ink' : 'text-muted hover:bg-surface/60 hover:text-ink'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      style={{ backgroundColor: g.accentHex }}
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                    />
                    <span className="text-xs truncate">{g.label}</span>
                  </div>
                  <span className="font-mono text-[10px] opacity-75">{g.freqMhz}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};

