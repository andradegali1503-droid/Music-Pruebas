import React from 'react';
import { Moon, Search, Sun } from 'lucide-react';
import { usePlayer } from '../state/PlayerContext';

export type ActiveView = 'portada' | 'resultados' | 'radio' | 'archivo';

interface EditorialHeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  resultsCount: number;
  favoritesCount: number;
}

export const EditorialHeader: React.FC<EditorialHeaderProps> = ({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  resultsCount,
  favoritesCount,
}) => {
  const { theme, toggleTheme } = usePlayer();

  const navItems: Array<{ id: ActiveView; num: string; label: string; badge?: number }> = [
    { id: 'portada', num: '01', label: 'Portada' },
    { id: 'resultados', num: '02', label: 'Explorar', badge: resultsCount > 0 ? resultsCount : undefined },
    { id: 'radio', num: '03', label: 'En el aire' },
    { id: 'archivo', num: '04', label: 'Mi archivo', badge: favoritesCount > 0 ? favoritesCount : undefined },
  ];

  return (
    <header role="banner" className="border-b border-hairline bg-paper/95 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-3 pb-3 md:pt-4 md:pb-3">
        {/* Cabecera superior compacta */}
        <div className="flex items-center justify-between gap-3 pb-3 md:border-b md:border-hairline">
          <button
            type="button"
            onClick={() => onNavigate('portada')}
            className="text-left group cursor-pointer flex items-baseline gap-2.5"
          >
            <h1 className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-ink group-hover:text-accent transition-colors">
              Folio Sonoro
            </h1>
            <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              Revista Musical
            </span>
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden lg:inline font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              Edición Digital
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Cambiar a modo noche' : 'Cambiar a modo papel'}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-full border border-hairline bg-surface/60 hover:border-ink transition-colors cursor-pointer text-xs font-medium text-ink"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{theme === 'light' ? 'Noche' : 'Papel'}</span>
            </button>
          </div>
        </div>

        {/* Buscador táctil amigable + navegación de escritorio */}
        <div className="pt-1 md:pt-3 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <nav
            aria-label="Secciones de la revista"
            className="hidden md:flex items-center gap-1.5"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-2 rounded-full text-sm transition-colors cursor-pointer inline-flex items-center gap-2 ${
                    active
                      ? 'bg-ink text-paper font-medium'
                      : 'text-muted hover:text-ink hover:bg-surface'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-60">{item.num}</span>
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[11px] font-mono px-1.5 py-0.5 rounded-full ${
                        active ? 'bg-paper/20 text-paper' : 'bg-surface text-ink'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <form onSubmit={onSearchSubmit} role="search" className="w-full md:max-w-sm lg:max-w-md">
            <label htmlFor="editorial-search" className="sr-only">
              Buscar canciones, artistas o álbumes
            </label>
            <div className="flex items-center rounded-full bg-surface/80 border border-hairline focus-within:border-accent focus-within:bg-paper transition-colors px-3.5 py-1.5">
              <Search className="w-4 h-4 text-muted mr-2.5 shrink-0" aria-hidden="true" />
              <input
                id="editorial-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar canción, artista o álbum…"
                className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none min-h-[34px]"
              />
              <button
                type="submit"
                className="ml-2 px-3.5 py-1.5 rounded-full text-xs font-medium bg-ink text-paper hover:bg-accent hover:text-white transition-colors cursor-pointer shrink-0 min-h-[34px]"
              >
                Buscar
              </button>
            </div>
          </form>
        </div>
      </div>
    </header>
  );
};
