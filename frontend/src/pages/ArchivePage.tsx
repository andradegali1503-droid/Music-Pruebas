import React, { useState } from 'react';
import {
  Bookmark,
  Clock,
  Download,
  Flame,
  FolderPlus,
  Play,
  Radio as RadioIcon,
  Trash2,
} from 'lucide-react';
import { TrackEntry } from '../components/TrackEntry';
import { Badge, Button, Chip, Eyebrow, SurfaceCard } from '../components/ui/Primitives';
import { usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';

interface ArchivePageProps {
  onOpenArticle: (track: Track) => void;
}

type ArchiveTab = 'favoritos' | 'playlists' | 'historial' | 'emisoras';

export const ArchivePage: React.FC<ArchivePageProps> = ({ onOpenArticle }) => {
  const {
    favorites,
    recentlyPlayed,
    mostPlayedTracks,
    playCounts,
    playlists,
    favoriteStations,
    createPlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    playTrack,
    playRadio,
    toggleFavoriteStation,
    genreTheme,
    notify,
  } = usePlayer();

  const [tab, setTab] = useState<ArchiveTab>('favoritos');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  const [activePlaylistId, setActivePlaylistId] = useState<string>(
    playlists[0]?.id || '',
  );

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    const created = createPlaylist(newPlaylistName, newPlaylistDesc);
    setNewPlaylistName('');
    setNewPlaylistDesc('');
    setActivePlaylistId(created.id);
  };

  const handleExportLibraryJson = () => {
    const payload = {
      app: 'Folio Sonoro Studio Pro',
      exportedAt: new Date().toISOString(),
      favorites,
      playlists,
      favoriteStations,
      recentlyPlayed,
      playCounts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `folio-sonoro-coleccion-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Colección exportada en formato JSON', 'studio');
  };

  const selectedPlaylist =
    playlists.find((p) => p.id === activePlaylistId) || playlists[0];

  return (
    <section
      aria-labelledby="archive-heading"
      className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-8"
    >
      {/* Cabecera con estadísticas y exportación JSON */}
      <div className="border-b border-hairline pb-6 flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <Eyebrow>Biblioteca Personal &amp; Playlists</Eyebrow>
          <h2 id="archive-heading" className="font-display text-h2 font-bold text-ink mt-2">
            Mi archivo
          </h2>
          <p className="text-sm sm:text-base text-muted mt-1 max-w-2xl">
            Gestiona tus canciones favoritas, crea playlists a medida, consulta tu historial de
            reproducción y exporta una copia de seguridad completa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" onClick={handleExportLibraryJson}>
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar colección (.JSON)</span>
          </Button>
        </div>
      </div>

      {/* Pestañas de Biblioteca (Favoritos, Mis Playlists, Recientes y Más Escuchadas, Emisoras Fijadas) */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Secciones de Mi archivo">
        <Chip
          selected={tab === 'favoritos'}
          onClick={() => setTab('favoritos')}
        >
          <Bookmark className="w-3.5 h-3.5 inline mr-1.5" />
          Favoritos ({favorites.length})
        </Chip>
        <Chip
          selected={tab === 'playlists'}
          onClick={() => setTab('playlists')}
        >
          <FolderPlus className="w-3.5 h-3.5 inline mr-1.5" />
          Mis Playlists ({playlists.length})
        </Chip>
        <Chip
          selected={tab === 'historial'}
          onClick={() => setTab('historial')}
        >
          <Clock className="w-3.5 h-3.5 inline mr-1.5" />
          Recientes &amp; Más Escuchadas ({recentlyPlayed.length})
        </Chip>
        <Chip
          selected={tab === 'emisoras'}
          onClick={() => setTab('emisoras')}
        >
          <RadioIcon className="w-3.5 h-3.5 inline mr-1.5" />
          Emisoras Fijadas ({favoriteStations.length})
        </Chip>
      </div>

      {/* TAB 1: FAVORITOS */}
      {tab === 'favoritos' && (
        <div>
          {favorites.length === 0 ? (
            <SurfaceCard className="p-10 text-center space-y-3">
              <p className="font-display text-2xl text-ink/85">
                Tu colección de favoritos está vacía.
              </p>
              <p className="text-sm text-muted max-w-md mx-auto">
                Pulsa el icono de marcador o corazón en cualquier canción para conservarla en tu
                dispositivo.
              </p>
            </SurfaceCard>
          ) : (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-muted">
                  {favorites.length} obras guardadas
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void playTrack(favorites[0], favorites)}
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Reproducir todos mis favoritos</span>
                </Button>
              </div>
              {favorites.map((track, idx) => (
                <TrackEntry
                  key={track.id}
                  index={idx}
                  track={track}
                  onPlay={(t) => void playTrack(t, favorites)}
                  onOpenArticle={onOpenArticle}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MIS PLAYLISTS PERSONALIZADAS */}
      {tab === 'playlists' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Creador y Selector de Playlists */}
          <div className="lg:col-span-4 space-y-6">
            <SurfaceCard className="p-5 space-y-4">
              <h3 className="font-display text-lg font-bold text-ink">
                Crear nueva Playlist
              </h3>
              <form onSubmit={handleCreatePlaylist} className="space-y-3">
                <div>
                  <label htmlFor="pl-name" className="block text-xs font-medium text-muted mb-1">
                    Nombre de la lista
                  </label>
                  <input
                    id="pl-name"
                    type="text"
                    required
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="Ej. Jazz para programar…"
                    className="w-full rounded-xl bg-surface border border-hairline px-3.5 py-2 text-sm text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label htmlFor="pl-desc" className="block text-xs font-medium text-muted mb-1">
                    Descripción breve (opcional)
                  </label>
                  <input
                    id="pl-desc"
                    type="text"
                    value={newPlaylistDesc}
                    onChange={(e) => setNewPlaylistDesc(e.target.value)}
                    placeholder="Selección personal…"
                    className="w-full rounded-xl bg-surface border border-hairline px-3.5 py-2 text-sm text-ink focus:outline-none focus:border-accent"
                  />
                </div>
                <Button type="submit" variant="primary" size="md" className="w-full">
                  <FolderPlus className="w-4 h-4" />
                  <span>Crear Playlist</span>
                </Button>
              </form>
            </SurfaceCard>

            <div className="space-y-2.5">
              {playlists.map((pl) => {
                const isSelected = selectedPlaylist?.id === pl.id;
                return (
                  <div
                    key={pl.id}
                    onClick={() => setActivePlaylistId(pl.id)}
                    style={
                      isSelected
                        ? {
                            backgroundImage: genreTheme.bgGradient,
                            borderColor: genreTheme.accentHex,
                          }
                        : undefined
                    }
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'text-white shadow-md'
                        : 'bg-elevated border-hairline text-ink hover:border-ink/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold truncate">
                        {pl.name}
                      </div>
                      <div
                        className={`text-xs truncate ${
                          isSelected ? 'text-white/75' : 'text-muted'
                        }`}
                      >
                        {pl.tracks.length} canciones · {pl.description}
                      </div>
                    </div>
                    {playlists.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deletePlaylist(pl.id);
                        }}
                        aria-label={`Eliminar playlist ${pl.name}`}
                        className={`p-2 rounded-full ${
                          isSelected
                            ? 'text-white/75 hover:text-white'
                            : 'text-muted hover:text-accent'
                        } cursor-pointer`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Contenido de la Playlist Seleccionada */}
          <div className="lg:col-span-8">
            {selectedPlaylist ? (
              <SurfaceCard className="p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-4">
                  <div>
                    <Badge tone="studio">Playlist Personal</Badge>
                    <h3 className="font-display text-2xl font-bold text-ink mt-1">
                      {selectedPlaylist.name}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted">
                      {selectedPlaylist.description} · {selectedPlaylist.tracks.length} obras
                    </p>
                  </div>
                  {selectedPlaylist.tracks.length > 0 && (
                    <Button
                      variant="primary"
                      size="md"
                      onClick={() =>
                        void playTrack(selectedPlaylist.tracks[0], selectedPlaylist.tracks)
                      }
                    >
                      <Play className="w-4 h-4" />
                      <span>Escuchar Playlist</span>
                    </Button>
                  )}
                </div>

                {selectedPlaylist.tracks.length === 0 ? (
                  <div className="py-10 text-center space-y-2">
                    <p className="font-display text-lg text-ink/80">
                      Esta playlist aún no tiene canciones.
                    </p>
                    <p className="text-xs text-muted">
                      Usa el botón de carpeta (+) en cualquier pista de Portada, Explorar o en el
                      reproductor para añadir canciones aquí.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-hairline">
                    {selectedPlaylist.tracks.map((t, idx) => (
                      <div key={t.id} className="relative">
                        <TrackEntry
                          index={idx}
                          track={t}
                          onPlay={(track) => void playTrack(track, selectedPlaylist.tracks)}
                          onOpenArticle={onOpenArticle}
                        />
                        <button
                          type="button"
                          onClick={() => removeTrackFromPlaylist(selectedPlaylist.id, t.id)}
                          className="text-[11px] font-mono text-muted hover:text-accent underline ml-9 mb-2 inline-block cursor-pointer"
                        >
                          Quitar de {selectedPlaylist.name}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </SurfaceCard>
            ) : null}
          </div>
        </div>
      )}

      {/* TAB 3: HISTORIAL RECIENTE Y MÁS ESCUCHADAS */}
      {tab === 'historial' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-hairline pb-3">
              <Clock className="w-4 h-4 text-accent" />
              <h3 className="font-display text-xl font-bold text-ink">
                Reproducidas recientemente
              </h3>
            </div>
            {recentlyPlayed.length === 0 ? (
              <p className="text-sm text-muted italic py-6">
                Aún no has reproducido ninguna pista en esta sesión.
              </p>
            ) : (
              <div>
                {recentlyPlayed.map((t, idx) => (
                  <TrackEntry
                    key={`rec-${t.id}`}
                    index={idx}
                    track={t}
                    onPlay={(track) => void playTrack(track, recentlyPlayed)}
                    onOpenArticle={onOpenArticle}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-hairline pb-3">
              <Flame className="w-4 h-4 text-accent" />
              <h3 className="font-display text-xl font-bold text-ink">
                Más escuchadas (Most Played)
              </h3>
            </div>
            {mostPlayedTracks.length === 0 ? (
              <p className="text-sm text-muted italic py-6">
                Tus canciones más reproducidas aparecerán aquí automáticamente.
              </p>
            ) : (
              <div>
                {mostPlayedTracks.slice(0, 10).map((t, idx) => (
                  <TrackEntry
                    key={`most-${t.id}`}
                    index={idx}
                    track={t}
                    onPlay={(track) => void playTrack(track, mostPlayedTracks)}
                    onOpenArticle={onOpenArticle}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: EMISORAS DE RADIO FIJADAS */}
      {tab === 'emisoras' && (
        <div>
          {favoriteStations.length === 0 ? (
            <SurfaceCard className="p-10 text-center space-y-3">
              <p className="font-display text-2xl text-ink/85">
                No tienes emisoras fijadas en tu dial.
              </p>
              <p className="text-sm text-muted max-w-md mx-auto">
                Ve a la sección «En el aire» y pulsa el icono de marcador en cualquier emisora de
                radio para tenerla siempre a mano.
              </p>
            </SurfaceCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {favoriteStations.map((st) => (
                <SurfaceCard key={st.id} className="p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="font-mono text-[10px] uppercase text-muted">
                      {st.pais} · {st.bitrate ? `${st.bitrate} kbps` : 'STREAM'}
                    </div>
                    <h3 className="font-display text-xl font-bold text-ink mt-1">
                      {st.nombre}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Button variant="primary" size="sm" onClick={() => void playRadio(st)}>
                      <RadioIcon className="w-3.5 h-3.5" />
                      <span>Sintonizar</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleFavoriteStation(st)}
                    >
                      Quitar
                    </Button>
                  </div>
                </SurfaceCard>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
