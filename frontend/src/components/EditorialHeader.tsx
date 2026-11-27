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
    { id: 'resultados', num: '02', label: 'Resultados', badge: resultsCount > 0 ? resultsCount : undefined },
    { id: 'radio', num: '03', label: 'En el aire' },
    { id: 'archivo', num: '04', label: 'Mi archivo', badge: favoritesCount > 0 ? favoritesCount : undefined },
  ];

  return (
    <header role="banner" className="border-b border-hairline bg-paper/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-4 pb-3">
        {/* Franja superior tipo periódico / revista */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3 text-[11px] font-mono uppercase tracking-[0.16em] text-muted">
          <span>EDICIÓN DIGITAL · ARCHIVO SONORO UNIFICADO</span>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline">MULTI-FUENTE · SIN DUPLICADOS</span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Cambiar a modo tinta nocturna' : 'Cambiar a modo papel cálido'}
              className="inline-flex items-center gap-1.5 px-2 py-1 border border-hairline hover:border-ink transition-colors cursor-pointer text-ink"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" aria-hidden="true" /> : <Sun className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{theme === 'light' ? 'NOCHE' : 'PAPEL'}</span>
            </button>
          </div>
        </div>

        {/* Cabecera principal + buscador */}
        <div className="py-4 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('portada')}
              className="text-left group cursor-pointer"
            >
              <span className="block font-mono text-[11px] uppercase tracking-[0.2em] text-accent mb-1">
                REVISTA &amp; ÍNDICE MUSICAL
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight leading-none text-ink group-hover:text-accent transition-colors">
                Folio Sonoro
              </h1>
            </button>
          </div>

          <form onSubmit={onSearchSubmit} role="search" className="w-full lg:max-w-md">
            <label htmlFor="editorial-search" className="sr-only">
              Buscar canciones, artistas o álbumes
            </label>
            <div className="flex items-center border-b-2 border-ink focus-within:border-accent transition-colors pb-1.5">
              <Search className="w-4 h-4 text-muted mr-2.5 shrink-0" aria-hidden="true" />
              <input
                id="editorial-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar obra, artista o ISRC…"
                className="w-full bg-transparent text-sm sm:text-base text-ink placeholder:text-muted focus:outline-none"
              />
              <button
                type="submit"
                className="ml-3 font-mono text-xs uppercase tracking-[0.15em] px-3 py-1.5 bg-ink text-paper hover:bg-accent hover:text-white transition-colors cursor-pointer shrink-0"
              >
                Buscar
              </button>
            </div>
          </form>
        </div>

        {/* Navegación numerada */}
        <nav aria-label="Secciones de la revista" className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 border-t border-hairline">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`py-1.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'border-accent text-accent font-medium'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                <span className="mr-1.5 opacity-60">{item.num}</span>
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="ml-1.5 text-[10px] px-1.5 py-0.5 bg-surface border border-hairline text-ink">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
