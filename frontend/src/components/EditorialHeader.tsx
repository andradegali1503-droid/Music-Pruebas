import React, { useEffect, useRef, useState } from 'react';
import { Clock, Moon, Search, Sun, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { usePlayer } from '../state/PlayerContext';
import { Button } from './ui/Primitives';

export type ActiveView = 'portada' | 'resultados' | 'radio' | 'archivo';

const SUGGESTIONS = ['Daft Punk', 'Radiohead', 'Kamasi Washington', 'Natalia Lafourcade'];

interface EditorialHeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onQuickSearch: (q: string) => void;
  recentSearches: string[];
  resultsCount: number;
  favoritesCount: number;
}

const FolioLogoMark: React.FC = () => (
  <svg
    width="34"
    height="34"
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect width="36" height="36" rx="10" className="fill-accent" />
    <circle cx="18" cy="18" r="9.5" className="stroke-on-accent" strokeWidth="1.75" />
    <path d="M18 11.5a6.5 6.5 0 0 1 6.5 6.5" className="stroke-on-accent" strokeWidth="1.75" strokeLinecap="round" />
    <circle cx="18" cy="18" r="2.5" className="fill-on-accent" />
  </svg>
);

export const EditorialHeader: React.FC<EditorialHeaderProps> = ({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onQuickSearch,
  recentSearches,
  resultsCount,
  favoritesCount,
}) => {
  const { theme, toggleTheme, isOnline } = usePlayer();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMobileSearchOpen(true);
        setTimeout(() => inputRef.current?.focus(), 40);
      } else if (!inInput && e.key === '/') {
        e.preventDefault();
        setMobileSearchOpen(true);
        setTimeout(() => inputRef.current?.focus(), 40);
      } else if (e.key === 'Escape' && (focused || mobileSearchOpen)) {
        setFocused(false);
        setMobileSearchOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focused, mobileSearchOpen]);

  const navItems: Array<{ id: ActiveView; label: string; badge?: number }> = [
    { id: 'portada', label: 'Portada' },
    { id: 'resultados', label: 'Explorar', badge: resultsCount > 0 ? resultsCount : undefined },
    { id: 'radio', label: 'En el aire' },
    { id: 'archivo', label: 'Mi archivo', badge: favoritesCount > 0 ? favoritesCount : undefined },
  ];

  const handleFormBlur = (e: React.FocusEvent<HTMLFormElement>) => {
    if (!formRef.current?.contains(e.relatedTarget as Node)) {
      setFocused(false);
    }
  };

  return (
    <header role="banner" className="border-b border-hairline bg-paper/95 backdrop-blur-md sticky top-0 z-30">
      {!isOnline && (
        <div
          role="status"
          className="bg-accent text-on-accent text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 font-medium"
        >
          <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sin conexión a internet. Puedes seguir consultando tu archivo guardado.</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 md:py-3.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-3">
        {/* Marca propia + controles compactos en móvil (1 sola fila por defecto en 390px) */}
        <div className="flex items-center justify-between w-full md:w-auto gap-3">
          <button
            type="button"
            onClick={() => onNavigate('portada')}
            className="text-left group cursor-pointer inline-flex items-center gap-2.5"
          >
            <span className="group-hover:scale-105 transition-transform">
              <FolioLogoMark />
            </span>
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink group-hover:text-accent transition-colors">
              Folio Sonoro
            </span>
          </button>

          <div className="flex items-center gap-2 md:hidden">
            <Button
              variant="icon"
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                if (!mobileSearchOpen) {
                  setTimeout(() => inputRef.current?.focus(), 60);
                }
              }}
              aria-label={mobileSearchOpen ? 'Cerrar buscador' : 'Abrir buscador'}
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Search className="w-4 h-4" aria-hidden="true" />}
            </Button>
            <Button
              variant="icon"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Cambiar a modo noche' : 'Cambiar a modo día'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" aria-hidden="true" /> : <Sun className="w-4 h-4" aria-hidden="true" />}
            </Button>
          </div>
        </div>

        {/* Navegación de escritorio (>= 1024px) */}
        <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-1 bg-surface/75 p-1 rounded-full border border-hairline shrink-0">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`px-3.5 py-1.5 rounded-full text-sm whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-2 ${
                  active
                    ? 'bg-elevated text-ink font-semibold shadow-sm'
                    : 'text-muted hover:text-ink'
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-full bg-accent/15 text-accent">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Buscador (visible desde 768px md:, expandible en móvil) + Tema */}
        <div className={`${mobileSearchOpen ? 'flex' : 'hidden'} md:flex items-center gap-2.5 w-full md:w-auto shrink-0`}>
          <form
            ref={formRef}
            onBlur={handleFormBlur}
            onSubmit={(e) => {
              setFocused(false);
              setMobileSearchOpen(false);
              onSearchSubmit(e);
            }}
            role="search"
            className="w-full md:w-64 lg:w-72 xl:w-80 relative"
          >
            <label htmlFor="editorial-search" className="sr-only">
              Buscar canciones, artistas o álbumes
            </label>
            <div className="flex items-center rounded-full bg-elevated border border-hairline focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 transition-all pl-3.5 pr-1.5 py-1">
              <Search className="w-4 h-4 text-muted mr-2 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                id="editorial-search"
                type="search"
                value={searchQuery}
                onFocus={() => setFocused(true)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Buscar canción o artista…"
                className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none min-h-[34px]"
              />
              <button
                type="submit"
                className="ml-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-accent text-on-accent hover:bg-accent-hover transition-colors cursor-pointer shrink-0 min-h-[32px]"
              >
                Ir
              </button>
            </div>

            <AnimatePresence>
              {focused && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 right-0 mt-2 rounded-card border border-hairline bg-elevated p-3.5 shadow-player z-50 space-y-3"
                >
                  {recentSearches.length > 0 && (
                    <div>
                      <div className="text-[11px] font-medium text-muted mb-1.5 px-1 flex items-center gap-1.5">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>Recientes</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recentSearches.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => {
                              setFocused(false);
                              setMobileSearchOpen(false);
                              onQuickSearch(q);
                            }}
                            className="px-3 py-1 rounded-full bg-surface text-xs font-medium text-ink hover:bg-accent hover:text-on-accent transition-colors cursor-pointer"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="text-[11px] font-medium text-muted mb-1.5 px-1">
                      Sugerencias
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setFocused(false);
                            setMobileSearchOpen(false);
                            onQuickSearch(s);
                          }}
                          className="px-3 py-1 rounded-full border border-hairline text-xs text-muted hover:text-ink hover:border-ink/40 transition-colors cursor-pointer"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          <div className="hidden md:block">
            <Button
              variant="icon"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Cambiar a modo noche' : 'Cambiar a modo día'}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" aria-hidden="true" /> : <Sun className="w-4 h-4" aria-hidden="true" />}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};
