'use client'

import {
  autoUpdate,
  flip,
  FloatingFocusManager,
  FloatingPortal,
  offset,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useListNavigation,
  useRole,
  type Placement,
} from '@floating-ui/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { inputBase } from '@/lib/design-tokens'
import { cn } from '@/lib/utils'

export interface SelectOption<T extends string | number = string | number> {
  value: T
  label: string
  /** Option non sélectionnable (ex. mois hors plage du calendrier). */
  disabled?: boolean
}

export interface SelectProps<T extends string | number> {
  id?: string
  value: T
  onChange: (value: T) => void
  options: SelectOption<T>[]
  disabled?: boolean
  /** Classes additionnelles sur le déclencheur (ex. alignement avec d’autres champs). */
  className?: string
  /**
   * `full` : largeur 100 % (formulaires). `hug` : largeur selon le contenu (ex. calendrier).
   * @default 'full'
   */
  triggerWidth?: 'full' | 'hug'
  /** Placement du panneau. @default 'bottom-start' */
  placement?: Placement
  /**
   * Si false, pas de retournement au-dessus du trigger : le panneau reste en dessous et défile si besoin.
   * @default true
   */
  allowVerticalFlip?: boolean
  /** Largeur min du panneau (px), au moins max(reference, cette valeur). */
  minFloatingWidthPx?: number
  /** Hauteur max du panneau (scroll interne), bornée par l’espace viewport. @default 280 */
  maxListHeightPx?: number
  /** Tronquer le libellé sur le bouton. @default true */
  truncateTriggerLabel?: boolean
}

export function Select<T extends string | number>({
  id,
  value,
  onChange,
  options,
  disabled = false,
  className,
  triggerWidth = 'full',
  placement = 'bottom-start',
  allowVerticalFlip = true,
  minFloatingWidthPx,
  maxListHeightPx = 280,
  truncateTriggerLabel = true,
}: SelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const listRef = useRef<(HTMLElement | null)[]>([])
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const selectedIndex = useMemo(
    () => options.findIndex((o) => o.value === value),
    [options, value]
  )

  const middleware = useMemo(
    () => [
      offset(6),
      flip({
        padding: 8,
        ...(allowVerticalFlip ? {} : { mainAxis: false as const }),
      }),
      shift({ padding: 8, crossAxis: true }),
      size({
        apply({ availableHeight, availableWidth, rects, elements }) {
          const minW = minFloatingWidthPx ?? 0
          const refW = rects.reference.width
          const targetW = Math.max(refW, minW)
          const widthPx = Math.min(targetW, Math.max(120, availableWidth - 8))
          const maxH = Math.max(
            140,
            Math.min(availableHeight - 12, maxListHeightPx)
          )
          Object.assign(elements.floating.style, {
            width: `${widthPx}px`,
            maxHeight: `${maxH}px`,
          })
        },
        padding: 8,
      }),
    ],
    [allowVerticalFlip, minFloatingWidthPx, maxListHeightPx]
  )

  const { refs, floatingStyles, context } = useFloating<HTMLButtonElement>({
    strategy: 'fixed',
    placement,
    open: isOpen,
    onOpenChange: setIsOpen,
    whileElementsMounted: (reference, floating, update) =>
      autoUpdate(reference, floating, update, {
        // Dans une modale scrollable, on privilégie la stabilité au layout shift.
        layoutShift: false,
      }),
    middleware,
  })

  const click = useClick(context, { enabled: !disabled })
  const dismiss = useDismiss(context, { ancestorScroll: true })
  const role = useRole(context, { role: 'listbox' })
  const listNav = useListNavigation(context, {
    listRef,
    activeIndex,
    selectedIndex,
    onNavigate: setActiveIndex,
    loop: true,
  })

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    click,
    dismiss,
    role,
    listNav,
  ])

  useEffect(() => {
    if (!isOpen) return
    const idx = selectedIndex >= 0 ? selectedIndex : 0
    setActiveIndex(idx)
    // Laisser le temps au portal + items de monter, puis scroller sur l’option sélectionnée.
    let raf = 0
    let timeout: ReturnType<typeof setTimeout> | null = null
    let tries = 0

    const tryScroll = () => {
      tries += 1
      const container = scrollContainerRef.current
      if (container) {
        const selectedEl = container.querySelector<HTMLElement>(
          '[role="option"][aria-selected="true"]'
        )
        if (selectedEl) {
          selectedEl.scrollIntoView({ block: 'center' })
          return
        }
      }
      if (tries < 20) raf = requestAnimationFrame(tryScroll)
    }

    timeout = setTimeout(() => {
      raf = requestAnimationFrame(tryScroll)
    }, 0)

    return () => {
      if (timeout) clearTimeout(timeout)
      cancelAnimationFrame(raf)
    }
  }, [isOpen, selectedIndex])

  const selectedLabel = options.find((o) => o.value === value)?.label ?? ''

  return (
    <>
      <button
        id={id}
        ref={refs.setReference}
        type="button"
        disabled={disabled}
        className={cn(
          inputBase,
          triggerWidth === 'hug' && 'w-auto max-w-full min-w-0',
          'flex cursor-pointer items-center justify-between gap-2 text-left',
          'focus:ring-2 focus:ring-[#007AFF]/20',
          isOpen && 'border-[#007AFF]/50 ring-2 ring-[#007AFF]/20',
          disabled && 'cursor-not-allowed',
          className
        )}
        {...getReferenceProps()}
      >
        <span
          className={cn(
            'min-w-0 text-left',
            truncateTriggerLabel ? 'truncate' : 'whitespace-normal break-words'
          )}
        >
          {selectedLabel}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200',
            isOpen && 'rotate-180'
          )}
          aria-hidden
        />
      </button>

      {isOpen && (
        <FloatingPortal>
          <FloatingFocusManager context={context} modal={false}>
            <div
              ref={refs.setFloating}
              style={floatingStyles}
              className="z-[260] flex min-h-0 flex-col overflow-hidden rounded-xl border border-white/30 bg-white/70 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-lg"
              {...getFloatingProps()}
            >
              <div
                ref={scrollContainerRef}
                className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-1.5"
              >
                {options.map((option, i) => {
                  const isSelected = option.value === value
                  const isOptionDisabled = option.disabled === true
                  return (
                    <div
                      key={String(option.value)}
                      ref={(node) => {
                        listRef.current[i] = node
                      }}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={isOptionDisabled || undefined}
                      tabIndex={activeIndex === i ? 0 : -1}
                      className={cn(
                        'flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors select-none',
                        isSelected
                          ? 'bg-[#007AFF]/10 font-medium text-[#007AFF]'
                          : 'text-gray-700 hover:bg-black/5',
                        activeIndex === i && !isSelected && 'bg-black/5',
                        isOptionDisabled &&
                          'pointer-events-none cursor-not-allowed text-gray-400 opacity-50 hover:bg-transparent'
                      )}
                      {...getItemProps({
                        onClick() {
                          if (isOptionDisabled) return
                          onChange(option.value)
                          setIsOpen(false)
                        },
                      })}
                    >
                      <span className="min-w-0 flex-1 break-words pr-1">{option.label}</span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </FloatingFocusManager>
        </FloatingPortal>
      )}
    </>
  )
}
