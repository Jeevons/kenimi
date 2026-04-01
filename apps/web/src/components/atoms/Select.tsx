'use client'

import {
  useFloating,
  useClick,
  useDismiss,
  useRole,
  useListNavigation,
  useInteractions,
  FloatingFocusManager,
  offset,
  flip,
  size,
  autoUpdate,
} from '@floating-ui/react'
import { useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

interface SelectOption<T extends string | number> {
  value: T
  label: string
}

interface SelectProps<T extends string | number> {
  id?: string
  value: T
  onChange: (value: T) => void
  options: SelectOption<T>[]
  disabled?: boolean
}

export function Select<T extends string | number>({
  id,
  value,
  onChange,
  options,
  disabled = false,
}: SelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const listRef = useRef<(HTMLElement | null)[]>([])

  const { refs, floatingStyles, context } = useFloating<HTMLButtonElement>({
    open: isOpen,
    onOpenChange: setIsOpen,
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip({ padding: 8 }),
      size({
        apply({ rects, elements }) {
          Object.assign(elements.floating.style, {
            width: `${rects.reference.width}px`,
          })
        },
        padding: 8,
      }),
    ],
  })

  const click = useClick(context, { enabled: !disabled })
  const dismiss = useDismiss(context)
  const role = useRole(context, { role: 'listbox' })
  const listNav = useListNavigation(context, {
    listRef,
    activeIndex,
    selectedIndex: options.findIndex((o) => o.value === value),
    onNavigate: setActiveIndex,
    loop: true,
  })

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    click,
    dismiss,
    role,
    listNav,
  ])

  const selectedLabel = options.find((o) => o.value === value)?.label ?? ''

  return (
    <>
      <button
        id={id}
        ref={refs.setReference}
        type="button"
        disabled={disabled}
        className={[
          'flex w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition-colors',
          'focus:border-[#007AFF] focus:ring-2 focus:ring-[#007AFF]/20',
          'disabled:opacity-60 disabled:cursor-not-allowed',
          isOpen ? 'border-[#007AFF] ring-2 ring-[#007AFF]/20' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        {...getReferenceProps()}
      >
        <span className="min-w-0 truncate text-left">{selectedLabel}</span>
        <ChevronDown
          className={`h-4 w-4 flex-shrink-0 text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <FloatingFocusManager context={context} modal={false}>
          <div
            ref={refs.setFloating}
            style={floatingStyles}
            className="z-50 overflow-hidden rounded-xl border border-white/30 bg-white/70 shadow-[0_8px_32px_rgba(0,0,0,0.12)] backdrop-blur-lg"
            {...getFloatingProps()}
          >
            <div className="p-1.5">
              {options.map((option, i) => {
                const isSelected = option.value === value
                return (
                  <div
                    key={option.value}
                    ref={(node) => {
                      listRef.current[i] = node
                    }}
                    role="option"
                    aria-selected={isSelected}
                    tabIndex={activeIndex === i ? 0 : -1}
                    className={[
                      'flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors select-none',
                      isSelected
                        ? 'bg-[#007AFF]/10 font-medium text-[#007AFF]'
                        : 'text-gray-700 hover:bg-black/5',
                      activeIndex === i && !isSelected ? 'bg-black/5' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    {...getItemProps({
                      onClick() {
                        onChange(option.value)
                        setIsOpen(false)
                      },
                    })}
                  >
                    <span>{option.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 flex-shrink-0" />}
                  </div>
                )
              })}
            </div>
          </div>
        </FloatingFocusManager>
      )}
    </>
  )
}
