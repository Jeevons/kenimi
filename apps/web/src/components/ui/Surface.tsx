'use client'

import type { ComponentPropsWithoutRef, ElementType } from 'react'
import { appCardSurface } from '@/lib/design-tokens'
import { cn } from '@/lib/utils'

export type SurfaceVariant = 'default' | 'subtle' | 'liquid'

type SurfaceOwnProps = {
  asElement?: ElementType
  variant?: SurfaceVariant
  className?: string
}

export type SurfaceProps = SurfaceOwnProps &
  Omit<ComponentPropsWithoutRef<'div'>, keyof SurfaceOwnProps>

const VARIANT_CLASSES: Record<SurfaceVariant, string> = {
  default: appCardSurface,
  subtle: 'rounded-[24px] bg-white/70 border border-gray-100 shadow-sm',
  liquid: 'rounded-[24px] liquid-glass-surface',
}

export function Surface({
  asElement,
  variant = 'default',
  className,
  ...props
}: SurfaceProps) {
  const Comp = (asElement ?? 'div') as ElementType
  return (
    <Comp
      className={cn('transition-colors', VARIANT_CLASSES[variant], className)}
      {...props}
    />
  )
}

