import React from 'react';
import { TrackEntry } from '../components/TrackEntry';
import { usePlayer } from '../state/PlayerContext';
import type { Track } from '../types';

interface ArchivePageProps {
  onOpenArticle: (track: Track) => void;
}

export const ArchivePage: React.FC<ArchivePageProps> = ({ onOpenArticle }) => {
  const { favorites, playTrack } = usePlayer();

  return (
    <section aria-labelledby="archive-heading" className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
      <div className="border-b border-hairline pb-6 mb-4">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
          04 · Colección personal
        </span>
        <h2 id="archive-heading" className="font-serif text-3xl sm:text-5xl font-semibold text-ink mt-1">
          Mi archivo
        </h2>
        <p className="text-sm sm:text-base text-muted mt-2 max-w-2xl">
          Selección de obras guardadas en tu dispositivo. Conserva sus fuentes verificadas, carátulas e identificadores ISRC.
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="py-16 border-b border-hairline">
          <p className="font-serif text-2xl text-ink/80">El archivo está en blanco.</p>
          <p className="text-sm text-muted mt-2">
            Pulsa el marcador en cualquier entrada editorial para conservarla aquí.
          </p>
        </div>
      ) : (
        <div>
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
    </section>
  );
};
