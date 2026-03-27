export const glassCard = 'bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl'
export const glassPanel = 'bg-white/5 backdrop-blur-lg border border-white/10 rounded-3xl'

export const designTokens = {
  glass: {
    card: glassCard,
    panel: glassPanel,
  },
  borderRadius: {
    card: 'rounded-2xl',
    panel: 'rounded-3xl',
  },
} as const
