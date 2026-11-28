import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  active?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-ink text-paper hover:bg-accent hover:text-on-accent shadow-sm active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed',
  secondary:
    'bg-elevated/90 text-ink border border-hairline hover:border-ink/40 hover:bg-surface/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-surface/70 active:scale-[0.97] disabled:opacity-40',
  icon:
    'bg-elevated/90 text-muted border border-hairline hover:text-ink hover:border-ink/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] active:scale-[0.94] disabled:opacity-40',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 text-xs',
  md: 'min-h-[42px] px-4 text-xs sm:text-sm',
  lg: 'min-h-[48px] px-6 text-sm',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  active = false,
  className = '',
  children,
  ...props
}) => {
  const activeStyle = active
    ? variant === 'primary'
      ? '!bg-accent !text-on-accent hover:!bg-accent-hover shadow-md'
      : '!border-accent !text-accent !bg-surface'
    : '';

  const shape = variant === 'icon' ? 'w-[42px] h-[42px] p-0 justify-center' : SIZE_CLASSES[size];

  return (
    <button
      {...props}
      className={`group inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] cursor-pointer ${VARIANT_CLASSES[variant]} ${shape} ${activeStyle} ${className}`}
    >
      {children}
    </button>
  );
};

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export const Chip: React.FC<ChipProps> = ({
  selected = false,
  className = '',
  children,
  ...props
}) => (
  <button
    type="button"
    aria-pressed={selected}
    {...props}
    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97] cursor-pointer ${
      selected
        ? 'border-accent bg-accent text-on-accent shadow-sm'
        : 'border-hairline bg-elevated/85 text-muted hover:text-ink hover:border-ink/40'
    } ${className}`}
  >
    {children}
  </button>
);

export const Eyebrow: React.FC<{
  tone?: 'accent' | 'studio' | 'muted';
  children: React.ReactNode;
  className?: string;
}> = ({ tone = 'accent', children, className = '' }) => {
  const toneClass =
    tone === 'studio'
      ? 'text-studio bg-studio/10 border-studio/25'
      : tone === 'muted'
        ? 'text-muted bg-surface/80 border-hairline'
        : 'text-accent bg-accent/10 border-accent/25';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] font-semibold ${toneClass} ${className}`}
    >
      {children}
    </span>
  );
};

interface BadgeProps {
  tone?: 'neutral' | 'accent' | 'studio' | 'muted';
  children: React.ReactNode;
  className?: string;
}

const BADGE_TONES = {
  neutral: 'bg-surface/90 text-ink border-hairline',
  accent: 'bg-accent/15 text-accent border-accent/30',
  studio: 'bg-studio/15 text-studio border-studio/30',
  muted: 'bg-surface/70 text-muted border-hairline',
};

export const Badge: React.FC<BadgeProps> = ({ tone = 'neutral', children, className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium tracking-tight ${BADGE_TONES[tone]} ${className}`}
  >
    {children}
  </span>
);

/**
 * High-End Double-Bezel (Doppelrand) Surface Card:
 * Machined outer shell + concentric inner core with subtle top specular highlight.
 */
export const SurfaceCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  doubleBezel?: boolean;
}> = ({ children, className = '', style, doubleBezel = true }) => {
  if (!doubleBezel) {
    return (
      <div
        style={style}
        className={`rounded-card bg-elevated border border-hairline shadow-card transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] ${className}`}
      >
        {children}
      </div>
    );
  }

  return (
    <div className="p-1.5 rounded-[1.5rem] bg-ink/[0.03] dark:bg-white/[0.03] border border-hairline/80 shadow-card transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]">
      <div
        style={style}
        className={`rounded-[calc(1.5rem-0.375rem)] bg-elevated border border-hairline/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)] ${className}`}
      >
        {children}
      </div>
    </div>
  );
};
