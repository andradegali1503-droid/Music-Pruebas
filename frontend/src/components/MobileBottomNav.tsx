import React from 'react';
import { Bookmark, Compass, Home, Radio } from 'lucide-react';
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
      <div className="grid grid-cols-4 h-16 px-1">
        {items.map((item) => {
          const active = activeView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              style={active ? { color: genreTheme.accentHex } : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-xl transition-all duration-300 cursor-pointer ${
                active ? 'font-semibold scale-105' : 'text-muted hover:text-ink'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" aria-hidden="true" />
                {item.badge !== undefined && (
                  <span
                    style={{
                      backgroundColor: genreTheme.accentHex,
                      color: '#0f172a',
                    }}
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-mono font-bold flex items-center justify-center transition-colors duration-500"
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
