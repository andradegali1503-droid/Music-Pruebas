import React from 'react';
import { Bookmark, Compass, Home, Radio } from 'lucide-react';
import { motion } from 'motion/react';
import { usePlayer } from '../state/PlayerContext';
import type { ActiveView } from './EditorialHeader';

interface MobileBottomNavProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  resultsCount: number;
  favoritesCount: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeView,
  onNavigate,
  resultsCount,
  favoritesCount,
}) => {
  const { genreTheme } = usePlayer();

  const items: Array<{
    id: ActiveView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'portada', label: 'Portada', icon: Home },
    {
      id: 'resultados',
      label: 'Explorar',
      icon: Compass,
      badge: resultsCount > 0 ? resultsCount : undefined,
    },
    { id: 'radio', label: 'Radio FM', icon: Radio },
    {
      id: 'archivo',
      label: 'Archivo',
      icon: Bookmark,
      badge: favoritesCount > 0 ? favoritesCount : undefined,
    },
  ];

  return (
    <nav
      aria-label="Navegación móvil"
      style={{
        backgroundImage: `linear-gradient(90deg, ${genreTheme.surfaceTint}, transparent 85%)`,
        borderColor: genreTheme.cardBorder,
      }}
      className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-paper/95 backdrop-blur-xl border-t pb-safe genre-smooth-bg"
    >
      <div className="flex items-center justify-between h-16 px-2.5 gap-1.5">
        {items.map((item) => {
          const active = activeView === item.id;
          const Icon = item.icon;
          return (
            <motion.button
              layout
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              style={
                active
                  ? {
                      backgroundImage: genreTheme.bgGradient,
                      borderColor: genreTheme.accentHex,
                      boxShadow: `0 6px 18px -4px ${genreTheme.glowColor}`,
                    }
                  : undefined
              }
              className={`relative flex items-center justify-center gap-2 min-h-[44px] rounded-full border transition-colors duration-300 cursor-pointer overflow-hidden ${
                active
                  ? 'flex-[1.65] px-4 text-white font-semibold'
                  : 'flex-1 px-2 border-transparent text-muted hover:text-ink'
              }`}
            >
              <div className="relative shrink-0">
                <Icon
                  className="w-5 h-5"
                  aria-hidden="true"
                />
                {item.badge !== undefined && !active && (
                  <span
                    style={{
                      backgroundColor: genreTheme.accentHex,
                      color: '#0f172a',
                    }}
                    className="absolute -top-1.5 -right-2 min-w-[15px] h-3.5 px-1 rounded-full text-[9px] font-mono font-bold flex items-center justify-center"
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>

              {/* El botón activo se extiende horizontalmente mostrando etiqueta y contador/frecuencia */}
              {active && (
                <motion.span
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -4 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs tracking-tight whitespace-nowrap flex items-center gap-1.5"
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      style={{
                        backgroundColor: genreTheme.accentHex,
                        color: '#0f172a',
                      }}
                      className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold"
                    >
                      {item.badge}
                    </span>
                  )}
                </motion.span>
              )}
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
