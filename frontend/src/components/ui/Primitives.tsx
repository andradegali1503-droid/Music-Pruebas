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
    'bg-ink text-paper hover:bg-accent hover:text-on-accent active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed',
  secondary:
    'bg-elevated text-ink border border-hairline hover:border-ink/50 hover:bg-surface/70 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed',
  ghost:
    'bg-transparent text-muted hover:text-ink hover:bg-surface/70 active:scale-[0.98] disabled:opacity-40',
  icon:
    'bg-elevated text-muted border border-hairline hover:text-ink hover:border-ink/50 active:scale-[0.96] disabled:opacity-40',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 text-xs',
  md: 'min-h-[42px] px-4 text-xs sm:text-sm',
  lg: 'min-h-[46px] px-6 text-sm',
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
      ? '!bg-accent !text-on-accent hover:!bg-accent-hover'
      : '!border-accent !text-accent !bg-surface'
    : '';

  const shape = variant === 'icon' ? 'w-[42px] h-[42px] p-0 justify-center' : SIZE_CLASSES[size];

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-150 cursor-pointer ${VARIANT_CLASSES[variant]} ${shape} ${activeStyle} ${className}`}
    >
      {children}
    </button>
  );
};

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export const Chip: React.FC<ChipProps> = ({ selected = false, className = '', children, ...props }) => (
  <button
    type="button"
    aria-pressed={selected}
    {...props}
    className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
      selected
        ? 'border-accent bg-accent text-on-accent'
        : 'border-hairline bg-elevated text-muted hover:text-ink hover:border-ink/40'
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
    tone === 'studio' ? 'text-studio' : tone === 'muted' ? 'text-muted' : 'text-accent';
  return (
    <span className={`inline-block font-mono text-[11px] uppercase tracking-[0.14em] font-medium ${toneClass} ${className}`}>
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
  neutral: 'bg-surface text-ink border-hairline',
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

export const SurfaceCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}> = ({ children, className = '', style }) => (
  <div
    style={style}
    className={`rounded-card bg-elevated border border-hairline shadow-card ${className}`}
  >
    {children}
  </div>
);
