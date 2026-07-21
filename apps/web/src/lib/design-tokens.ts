// ── Brand colors ──────────────────────────────────────────────
export const colors = {
  primary: '#007AFF',
  primaryHover: '#0066CC',
  secondary: '#64748B',
  tertiary: '#F5F7FA',
  neutral: '#F8FAFC',
} as const

// ── Glassmorphism ──────────────────────────────────────────────
export const glassCard = 'bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl'
export const glassPanel = 'bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl'

// Glass form panel (light background context)
export const glassFormPanel =
  'bg-white/10 backdrop-blur-2xl border border-gray-400/10 rounded-[28px] shadow-[0_1px_6px_rgba(0,0,0,0.04)]'

/** Carte pleine in-app — même rendu que `Surface` default (ex. Paramètres) */
export const appCardSurface =
  'rounded-[24px] bg-white border border-gray-100 shadow-sm'

// ── Form inputs ────────────────────────────────────────────────
export const inputBase =
  'w-full min-w-0 max-w-full bg-white/60 border border-gray-200/50 rounded-xl px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400/70 transition-all focus:border-[#007AFF]/50 focus:outline-none focus:ring-0 disabled:opacity-50 disabled:bg-gray-50 sm:px-4'

// ── Design tokens object ───────────────────────────────────────
export const designTokens = {
  colors,
  glass: {
    card: glassCard,
    panel: glassPanel,
    formPanel: glassFormPanel,
  },
  surface: {
    card: appCardSurface,
  },
  borderRadius: {
    card: 'rounded-2xl',
    panel: 'rounded-3xl',
    form: 'rounded-[28px]',
  },
  input: inputBase,
} as const
