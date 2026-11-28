import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronRight,
  Clock,
  Compass,
  Home,
  Menu,
  Moon,
  Radio,
  Search,
  Sparkles,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { GENRE_LIST, type GenreId } from '../design-tokens/genreThemes';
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

const FolioLogoMark: React.FC<{ accentHex?: string }> = ({ accentHex }) => (
  <svg
    width="34"
    height="34"
    viewBox="0 0 36 36"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect
      width="36"
      height="36"
      rx="10"
      style={accentHex ? { fill: accentHex } : undefined}
      className="fill-accent transition-colors duration-500"
    />
    <circle cx="18" cy="18" r="9.5" stroke="#0f172a" strokeWidth="1.85" />
    <path
      d="M18 11.5a6.5 6.5 0 0 1 6.5 6.5"
      stroke="#0f172a"
      strokeWidth="1.85"
      strokeLinecap="round"
    />
    <circle cx="18" cy="18" r="2.5" fill="#0f172a" />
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
  const {
    theme,
    toggleTheme,
    isOnline,
    activeGenreId,
    genreTheme,
    setActiveGenreId,
  } = usePlayer();

  const inputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const [focused, setFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [menuExpanded, setMenuExpanded] = useState(false);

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
      } else if (e.key === 'Escape' && (focused || mobileSearchOpen || menuExpanded)) {
        setFocused(false);
        setMobileSearchOpen(false);
        setMenuExpanded(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focused, mobileSearchOpen, menuExpanded]);

  const navItems: Array<{
    id: ActiveView;
    label: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    {
      id: 'portada',
      label: 'Portada',
      subtitle: 'Inicio, playlists y álbumes por género',
      icon: Home,
    },
    {
      id: 'resultados',
      label: 'Explorar',
      subtitle: 'Catálogo unificado y búsqueda instantánea',
      icon: Compass,
      badge: resultsCount > 0 ? resultsCount : undefined,
    },
    {
      id: 'radio',
      label: 'En el aire',
      subtitle: `Sintonizador RF en vivo (${genreTheme.freqMhz})`,
      icon: Radio,
    },
    {
      id: 'archivo',
      label: 'Mi archivo',
      subtitle: 'Tus canciones y obras favoritas guardadas',
      icon: Bookmark,
      badge: favoritesCount > 0 ? favoritesCount : undefined,
    },
  ];

  const handleFormBlur = (e: React.FocusEvent<HTMLFormElement>) => {
    if (!formRef.current?.contains(e.relatedTarget as Node)) {
      setFocused(false);
    }
  };

  const handleSelectGenreAndClose = (gId: GenreId) => {
    setActiveGenreId(gId);
  };

  return (
    <header
      role="banner"
      style={{
        backgroundImage: `linear-gradient(90deg, ${genreTheme.surfaceTint}, transparent 80%)`,
        borderColor: genreTheme.cardBorder,
      }}
      className="border-b bg-paper/95 backdrop-blur-xl sticky top-0 z-40 genre-smooth-bg"
    >
      {!isOnline && (
        <div
          role="status"
          className="bg-accent text-on-accent text-xs py-1.5 px-4 text-center flex items-center justify-center gap-2 font-medium"
        >
          <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sin conexión a internet. Puedes seguir consultando tu archivo guardado.</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 md:py-3.5">
        <div className="flex items-center justify-between gap-3">
          {/* Izquierda: Botón Navbar Toggle Expandible (Estilo Teléfono Central "≡ Music Player") + Marca */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMenuExpanded((v) => !v)}
              aria-expanded={menuExpanded}
              aria-controls="expandable-navbar-drawer"
              aria-label={menuExpanded ? 'Contraer menú de navegación' : 'Extender menú de navegación'}
              style={
                menuExpanded
                  ? {
                      backgroundColor: genreTheme.accentHex,
                      color: '#0f172a',
                      borderColor: genreTheme.accentHex,
                    }
                  : {
                      borderColor: genreTheme.cardBorder,
                    }
              }
              className={`h-10 rounded-full border px-3 inline-flex items-center gap-2 font-medium text-xs transition-all duration-300 cursor-pointer shrink-0 ${
                menuExpanded
                  ? 'shadow-md scale-[1.02]'
                  : 'bg-elevated/90 text-ink hover:bg-surface'
              }`}
            >
              {menuExpanded ? (
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span className="font-mono text-[11px] uppercase tracking-wider font-semibold hidden xs:inline sm:inline">
                {menuExpanded ? 'Cerrar' : 'Menú'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMenuExpanded(false);
                onNavigate('portada');
              }}
              className="text-left group cursor-pointer inline-flex items-center gap-2.5 min-w-0"
            >
              <span className="group-hover:scale-105 transition-transform">
                <FolioLogoMark accentHex={genreTheme.accentHex} />
              </span>
              <div className="truncate">
                <span className="font-display text-lg sm:text-2xl font-bold tracking-tight text-ink group-hover:text-accent transition-colors block leading-none truncate">
                  Folio Sonoro
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted block mt-0.5 truncate">
                  {genreTheme.label} · {genreTheme.freqMhz}
                </span>
              </div>
            </button>
          </div>

          {/* Centro: Navegación de escritorio con Píldoras que se Extienden Suavemente */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-1.5 bg-surface/80 p-1.5 rounded-full border border-hairline shrink-0"
          >
            {navItems.map((item) => {
              const active = activeView === item.id;
              const Icon = item.icon;
              return (
                <motion.button
                  layout
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  style={
                    active
                      ? {
                          backgroundImage: genreTheme.bgGradient,
                          borderColor: genreTheme.accentHex,
                        }
                      : undefined
                  }
                  className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition-all duration-300 cursor-pointer inline-flex items-center gap-2 border ${
                    active
                      ? 'text-white font-semibold shadow-sm'
                      : 'border-transparent text-muted hover:text-ink'
                  }`}
                >
                  <Icon
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      initial={{ opacity: 0, width: 0 }}
                      animate={{ opacity: 1, width: 'auto' }}
                      exit={{ opacity: 0, width: 0 }}
                      className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-black/25 text-white/90 overflow-hidden"
                    >
                      {item.id === 'radio' ? genreTheme.freqMhz : genreTheme.label}
                    </motion.span>
                  )}
                  {item.badge !== undefined && (
                    <span
                      style={{
                        backgroundColor: genreTheme.accentHex,
                        color: '#0f172a',
                      }}
                      className="text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-full"
                    >
                      {item.badge}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </nav>

          {/* Derecha: Buscador Expandible + Toggle Tema */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Buscador en escritorio */}
            <form
              ref={formRef}
              onBlur={handleFormBlur}
              onSubmit={(e) => {
                setFocused(false);
                setMobileSearchOpen(false);
                onSearchSubmit(e);
              }}
              role="search"
              className="hidden md:block relative"
            >
              <label htmlFor="editorial-search" className="sr-only">
                Buscar canciones, artistas o álbumes
              </label>
              <motion.div
                animate={{ width: focused ? 330 : 230 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center rounded-full bg-elevated border border-hairline focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20 transition-colors pl-3.5 pr-1.5 py-1 overflow-hidden"
              >
                <Search className="w-4 h-4 text-muted mr-2 shrink-0" aria-hidden="true" />
                <input
                  ref={inputRef}
                  id="editorial-search"
                  type="search"
                  value={searchQuery}
                  onFocus={() => setFocused(true)}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Buscar canción o artista…"
                  className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none min-h-[32px]"
                />
                <button
                  type="submit"
                  style={{
                    backgroundColor: genreTheme.accentHex,
                    color: '#0f172a',
                  }}
                  className="ml-1.5 px-3.5 py-1 rounded-full text-xs font-bold transition-transform active:scale-95 cursor-pointer shrink-0 min-h-[30px]"
                >
                  Ir
                </button>
              </motion.div>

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

            {/* Botón Buscador Expandible en Móvil */}
            <Button
              variant="icon"
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                if (!mobileSearchOpen) {
                  setTimeout(() => inputRef.current?.focus(), 80);
                }
              }}
              aria-label={mobileSearchOpen ? 'Cerrar buscador' : 'Abrir buscador'}
              aria-expanded={mobileSearchOpen}
              className="md:hidden"
            >
              {mobileSearchOpen ? (
                <X className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Search className="w-4 h-4" aria-hidden="true" />
              )}
            </Button>

            <Button
              variant="icon"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Cambiar a modo noche' : 'Cambiar a modo día'}
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>

        {/* Barra de Búsqueda Expandible en Móvil */}
        <AnimatePresence>
          {mobileSearchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="md:hidden overflow-hidden"
            >
              <form
                onSubmit={(e) => {
                  setMobileSearchOpen(false);
                  onSearchSubmit(e);
                }}
                role="search"
                className="pt-3 pb-1 space-y-2.5"
              >
                <div className="flex items-center rounded-full bg-elevated border border-hairline focus-within:border-accent pl-3.5 pr-1.5 py-1">
                  <Search className="w-4 h-4 text-muted mr-2 shrink-0" aria-hidden="true" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Buscar canción, álbum o artista…"
                    className="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none min-h-[36px]"
                  />
                  <button
                    type="submit"
                    style={{
                      backgroundColor: genreTheme.accentHex,
                      color: '#0f172a',
                    }}
                    className="ml-1.5 px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer shrink-0"
                  >
                    Buscar
                  </button>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setMobileSearchOpen(false);
                        onQuickSearch(s);
                      }}
                      className="px-3 py-1 rounded-full bg-surface border border-hairline text-xs text-ink whitespace-nowrap cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* PANEL NAVBAR TOGGLE EXPANDIBLE (Se extiende suavemente empujando o desplegando las secciones y géneros) */}
        <AnimatePresence>
          {menuExpanded && (
            <motion.div
              id="expandable-navbar-drawer"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div
                style={{
                  backgroundImage: genreTheme.bgGradient,
                  borderColor: genreTheme.cardBorder,
                  boxShadow: `0 18px 40px -12px ${genreTheme.glowColor}`,
                }}
                className="mt-3 mb-1 rounded-2xl border p-4 sm:p-6 text-white space-y-5 genre-smooth-bg"
              >
                {/* Navegación Extendida con Iconos, Subtítulos y Contadores */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {navItems.map((item) => {
                    const active = activeView === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setMenuExpanded(false);
                          onNavigate(item.id);
                        }}
                        style={
                          active
                            ? {
                                borderColor: genreTheme.accentHex,
                                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                              }
                            : undefined
                        }
                        className={`p-3.5 rounded-xl border text-left transition-all duration-300 flex items-center justify-between gap-3 cursor-pointer ${
                          active
                            ? 'shadow-md scale-[1.01]'
                            : 'border-white/10 bg-black/25 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            style={{
                              backgroundColor: active
                                ? genreTheme.accentHex
                                : 'rgba(255, 255, 255, 0.12)',
                              color: active ? '#0f172a' : '#ffffff',
                            }}
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors"
                          >
                            <Icon className="w-5 h-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-display text-base font-bold text-white truncate">
                                {item.label}
                              </span>
                              {item.badge !== undefined && (
                                <span
                                  style={{
                                    backgroundColor: genreTheme.accentHex,
                                    color: '#0f172a',
                                  }}
                                  className="px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold"
                                >
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-white/70 truncate">{item.subtitle}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/60 shrink-0" />
                      </button>
                    );
                  })}
                </div>

                {/* Selector de Atmósfera y Color por Género integrado en el Navbar Expandido */}
                <div className="pt-4 border-t border-white/15 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono uppercase tracking-wider text-white/80 flex items-center gap-1.5">
                      <Sparkles
                        className="w-3.5 h-3.5"
                        style={{ color: genreTheme.accentHex }}
                        aria-hidden="true"
                      />
                      <span>Tema y Frecuencia por Género (Transición en vivo):</span>
                    </span>
                    <span
                      style={{ color: genreTheme.accentHex }}
                      className="font-mono font-bold"
                    >
                      {genreTheme.freqMhz}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {GENRE_LIST.map((g) => {
                      const isSelected = activeGenreId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleSelectGenreAndClose(g.id)}
                          style={
                            isSelected
                              ? {
                                  backgroundColor: g.accentHex,
                                  color: '#0f172a',
                                }
                              : undefined
                          }
                          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 cursor-pointer flex items-center gap-2 ${
                            isSelected
                              ? 'shadow-md scale-105'
                              : 'bg-black/30 hover:bg-white/15 text-white/85 border border-white/15'
                          }`}
                        >
                          <span
                            style={{
                              backgroundColor: isSelected ? '#0f172a' : g.accentHex,
                            }}
                            className="w-2 h-2 rounded-full"
                          />
                          <span>{g.label}</span>
                          <span className="font-mono text-[10px] opacity-75">{g.freqMhz}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
};
