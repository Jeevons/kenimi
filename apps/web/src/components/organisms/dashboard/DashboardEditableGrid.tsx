'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ResponsiveGridLayout,
  useContainerWidth,
} from 'react-grid-layout'
import type { LayoutItem, ResponsiveLayouts } from 'react-grid-layout'
import { GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DASHBOARD_CARD_CLASSNAME } from '@/components/ui/dashboard-card'
import { useDashboardCustomization } from '@/components/providers/DashboardCustomizationProvider'
import { WIDGET_REGISTRY, type WidgetType } from './widget-registry'
import { DashboardProgressionCard } from './DashboardProgressionCard'
import { DashboardRecentPatientsCard } from './DashboardRecentPatientsCard'
import { DashboardTrialCard } from './DashboardTrialCard'
import { DashboardStatsCard } from './DashboardStatsCard'
import { DashboardSessionsMock } from './DashboardSessionsMock'
import { DashboardWidgetLibraryModal } from './DashboardWidgetLibraryModal'
import { denseDashboardCompactor } from './dashboard-dense-compactor'

// ── Types ──────────────────────────────────────────────────────

interface WidgetInstance {
  id: string
  type: WidgetType
}

export interface DashboardData {
  chartBars: { label: string; height: number; active: boolean }[]
  patients: {
    initials: string
    name: string
    exercise: string
    since: string
    color: string
    text: string
  }[]
  isTrial: boolean
  isUrgent: boolean
  daysLeft: number
  monthLabel: string
  miniBars: number[]
}

// ── Persistence ────────────────────────────────────────────────

const STORAGE_VERSION = 1

interface StoredState {
  version: number
  widgets: WidgetInstance[]
  layouts: Record<string, LayoutItem[]>
}

function getStorageKey(userEmail: string) {
  return `kenimi:dashboard:${userEmail}:v${STORAGE_VERSION}`
}

const BREAKPOINTS = { lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 } as const
const COLS = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 } as const

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n))
}

function deriveLayoutsFromLg(
  lg: LayoutItem[],
  colsByBp: Record<string, number>,
): Record<string, LayoutItem[]> {
  const out: Record<string, LayoutItem[]> = { lg: [...lg] }
  for (const [bp, cols] of Object.entries(colsByBp)) {
    if (bp === 'lg') continue
    out[bp] = lg.map((l) => {
      // Scale x/w from 12-col to target cols, clamp so it stays inside
      const scaledW = clamp(Math.round((l.w / COLS.lg) * cols), l.minW ?? 1, cols)
      const scaledX = clamp(Math.round((l.x / COLS.lg) * cols), 0, Math.max(0, cols - scaledW))
      return { ...l, x: scaledX, w: scaledW }
    })
  }
  return out
}

function getDefaultWidgets(): WidgetInstance[] {
  return [
    { id: 'progression_1rm_0', type: 'progression_1rm' },
    { id: 'recent_patients_0', type: 'recent_patients' },
    { id: 'trial_or_coming_0', type: 'trial_or_coming' },
    { id: 'recent_sessions_0', type: 'recent_sessions' },
    { id: 'stats_0', type: 'stats' },
  ]
}

function getDefaultLayouts(widgets: WidgetInstance[]): Record<string, LayoutItem[]> {
  const positionMap: Record<string, { x: number; y: number; w: number; h: number }> = {
    progression_1rm: { x: 0, y: 0, w: 7, h: 5 },
    recent_patients: { x: 0, y: 5, w: 4, h: 4 },
    trial_or_coming: { x: 4, y: 5, w: 3, h: 2 },
    recent_sessions: { x: 7, y: 0, w: 5, h: 6 },
    stats: { x: 7, y: 6, w: 5, h: 4 },
  }

  const lg: LayoutItem[] = widgets.map((w) => {
    const def = WIDGET_REGISTRY[w.type]
    const pos = positionMap[w.type] ?? {
      x: 0,
      y: 0,
      w: def.defaultW,
      h: def.defaultH,
    }
    return {
      i: w.id,
      ...pos,
      minW: def.minW,
      minH: def.minH,
      ...(def.maxW != null ? { maxW: def.maxW } : {}),
      ...(def.maxH != null ? { maxH: def.maxH } : {}),
    }
  })

  return deriveLayoutsFromLg(lg, COLS)
}

function applyWidgetConstraints(
  widgets: WidgetInstance[],
  layouts: Record<string, LayoutItem[]>,
): Record<string, LayoutItem[]> {
  const typeById = new Map(widgets.map((w) => [w.id, w.type] as const))

  const out: Record<string, LayoutItem[]> = {}
  for (const [bp, items] of Object.entries(layouts)) {
    out[bp] = items.map((l) => {
      const type = typeById.get(l.i)
      if (!type) return l
      const def = WIDGET_REGISTRY[type]
      const next: LayoutItem = {
        ...l,
        minW: def.minW,
        minH: def.minH,
        ...(def.maxW != null ? { maxW: def.maxW } : {}),
        ...(def.maxH != null ? { maxH: def.maxH } : {}),
      }
      // Keep layout valid after constraints update
      if (next.h < def.minH) next.h = def.minH
      if (def.maxH != null && next.h > def.maxH) next.h = def.maxH
      if (next.w < def.minW) next.w = def.minW
      if (def.maxW != null && next.w > def.maxW) next.w = def.maxW
      return next
    })
  }
  return out
}

function loadState(userEmail: string): StoredState | null {
  try {
    if (!userEmail) return null
    const raw = localStorage.getItem(getStorageKey(userEmail))
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredState
    if (parsed.version !== STORAGE_VERSION) return null

    const validWidgets = parsed.widgets.filter((w) => w.type in WIDGET_REGISTRY)
    const validIds = new Set(validWidgets.map((w) => w.id))
    const validLayouts: Record<string, LayoutItem[]> = {}
    for (const [bp, items] of Object.entries(parsed.layouts)) {
      validLayouts[bp] = items.filter((l: LayoutItem) => validIds.has(l.i))
    }

    return {
      version: STORAGE_VERSION,
      widgets: validWidgets,
      layouts: applyWidgetConstraints(validWidgets, validLayouts),
    }
  } catch {
    return null
  }
}

function saveState(userEmail: string, state: StoredState) {
  if (!userEmail) return
  localStorage.setItem(getStorageKey(userEmail), JSON.stringify(state))
}

// ── Component ──────────────────────────────────────────────────

interface DashboardEditableGridProps {
  data: DashboardData
  userEmail: string
}

export function DashboardEditableGrid({ data, userEmail }: DashboardEditableGridProps) {
  const { isLibraryOpen, closeLibrary, isEditing, setEditing } = useDashboardCustomization()
  const { width, containerRef, mounted: widthMounted } = useContainerWidth()
  const [widgets, setWidgets] = useState<WidgetInstance[]>([])
  const [layouts, setLayouts] = useState<Record<string, LayoutItem[]>>({})
  const [mounted, setMounted] = useState(false)
  const [pressingId, setPressingId] = useState<string | null>(null)
  const longPressTimerRef = useState<{ t: number | null }>({ t: null })[0]
  const [pointerFine, setPointerFine] = useState(false)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [isOverDeleteZone, setIsOverDeleteZone] = useState(false)

  useEffect(() => {
    // Desktop/trackpad/mouse: allow direct drag via handle without entering "edit mode".
    const mql = window.matchMedia?.('(pointer: fine)')
    if (!mql) return
    const apply = () => setPointerFine(mql.matches)
    apply()
    mql.addEventListener?.('change', apply)
    return () => mql.removeEventListener?.('change', apply)
  }, [])

  useEffect(() => {
    const stored = loadState(userEmail)
    if (stored) {
      setWidgets(stored.widgets)
      setLayouts(stored.layouts)
    } else {
      const defaults = getDefaultWidgets()
      setWidgets(defaults)
      setLayouts(getDefaultLayouts(defaults))
    }
    setMounted(true)
  }, [userEmail])

  useEffect(() => {
    if (!mounted) return
    saveState(userEmail, { version: STORAGE_VERSION, widgets, layouts })
  }, [widgets, layouts, userEmail, mounted])

  const activeWidgetTypes = useMemo(() => widgets.map((w) => w.type), [widgets])

  const handleLayoutChange = useCallback(
    (_current: readonly LayoutItem[], allLayouts: ResponsiveLayouts) => {
      const mutable: Record<string, LayoutItem[]> = {}
      for (const [bp, items] of Object.entries(allLayouts)) {
        if (items) mutable[bp] = [...items]
      }
      setLayouts(mutable)
    },
    [],
  )

  const addWidget = useCallback((type: WidgetType) => {
    const id = `${type}_${Date.now()}`
    const def = WIDGET_REGISTRY[type]

    setWidgets((prev) => [...prev, { id, type }])
    setLayouts((prev) => {
      const lgLayouts = prev.lg ?? []
      const maxY = lgLayouts.reduce((max, l) => Math.max(max, l.y + l.h), 0)
      const nextLg = [
        ...lgLayouts,
        {
          i: id,
          x: 0,
          y: maxY,
          w: def.defaultW,
          h: def.defaultH,
          minW: def.minW,
          minH: def.minH,
          ...(def.maxW != null ? { maxW: def.maxW } : {}),
          ...(def.maxH != null ? { maxH: def.maxH } : {}),
        },
      ]
      // Ensure all breakpoints get a layout entry for the new widget
      return deriveLayoutsFromLg(nextLg, COLS)
    })
  }, [])

  const removeWidget = useCallback((id: string) => {
    setWidgets((prev) => prev.filter((w) => w.id !== id))
    setLayouts((prev) => {
      const updated: Record<string, LayoutItem[]> = {}
      for (const [bp, bpLayouts] of Object.entries(prev)) {
        updated[bp] = bpLayouts.filter((l) => l.i !== id)
      }
      return updated
    })
  }, [])

  const renderWidgetContent = useCallback(
    (type: WidgetType) => {
      switch (type) {
        case 'progression_1rm':
          return <DashboardProgressionCard bars={data.chartBars} />
        case 'recent_patients':
          return <DashboardRecentPatientsCard patients={data.patients} />
        case 'trial_or_coming':
          return (
            <DashboardTrialCard
              isTrial={data.isTrial}
              isUrgent={data.isUrgent}
              daysLeft={data.daysLeft}
            />
          )
        case 'stats':
          return <DashboardStatsCard monthLabel={data.monthLabel} bars={data.miniBars} />
        case 'recent_sessions':
          return (
            <div className={`${DASHBOARD_CARD_CLASSNAME} h-full overflow-y-auto p-6`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-xl font-bold text-gray-900">Sessions récentes</h3>
                <span className="cursor-not-allowed select-none text-sm text-gray-300">
                  Voir toutes
                </span>
              </div>
              <DashboardSessionsMock />
            </div>
          )
        default:
          return null
      }
    },
    [data],
  )

  const ready = mounted && widthMounted

  const isSmallScreen = width < BREAKPOINTS.sm
  const gridMargin = useMemo(
    () => (isSmallScreen ? ([8, 8] as const) : ([24, 24] as const)),
    [isSmallScreen],
  )
  // Horizontal inset comes from the page (`px-6 lg:px-8`, same as AppHeader). Extra
  // containerPadding here doubled the gap vs the header on mobile.
  const gridContainerPadding = useMemo(() => [0, 0] as const, [])

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.t) {
      window.clearTimeout(longPressTimerRef.t)
      longPressTimerRef.t = null
    }
    setPressingId(null)
  }, [longPressTimerRef])

  const lastClientXRef = useRef<number>(0)

  // Edge strips act as delete targets (coordinates clamp to the viewport). On narrow
  // viewports, 64px from each side eats most of the width and the drag handle sits on
  // the left — the pointer starts already inside the zone. Use much thinner strips on small
  // screens; slightly tighter on the left where the handle lives.
  const deleteEdgeLeftPx = isSmallScreen ? 14 : 64
  const deleteEdgeRightPx = isSmallScreen ? 22 : 64
  const computeIsInDeleteZone = useCallback(
    (clientX: number) => {
      const w = window.innerWidth
      return clientX <= deleteEdgeLeftPx || clientX >= w - deleteEdgeRightPx
    },
    [deleteEdgeLeftPx, deleteEdgeRightPx],
  )

  useEffect(() => {
    if (!draggingId) return

    const updateFromMouse = (e: MouseEvent) => {
      lastClientXRef.current = e.clientX
      setIsOverDeleteZone(computeIsInDeleteZone(e.clientX))
    }
    const updateFromTouch = (e: TouchEvent) => {
      const x = e.touches?.[0]?.clientX ?? e.changedTouches?.[0]?.clientX
      if (x == null) return
      lastClientXRef.current = x
      setIsOverDeleteZone(computeIsInDeleteZone(x))
    }

    window.addEventListener('mousemove', updateFromMouse)
    window.addEventListener('touchmove', updateFromTouch, { passive: true })

    return () => {
      window.removeEventListener('mousemove', updateFromMouse)
      window.removeEventListener('touchmove', updateFromTouch)
    }
  }, [computeIsInDeleteZone, draggingId])

  return (
    <div ref={containerRef}>
      {ready && (
        <>
          {/* Drop zones (visible during drag) */}
          {draggingId && (
            <div
              className={cn(
                // Keep below AppHeader (header is z-40)
                'pointer-events-none fixed inset-y-0 left-0 right-0 z-30',
                'flex items-stretch justify-between',
              )}
              aria-hidden="true"
            >
              <div
                className={cn(
                  'relative transition-opacity',
                  isSmallScreen ? 'w-3.5' : 'w-16',
                  isOverDeleteZone ? 'opacity-100' : 'opacity-60',
                  // Arc / curved drop zone
                  'bg-gradient-to-r from-red-500/8 to-transparent',
                  'rounded-r-[999px]',
                )}
              />
              <div
                className={cn(
                  'relative transition-opacity',
                  isSmallScreen ? 'w-[22px]' : 'w-16',
                  isOverDeleteZone ? 'opacity-100' : 'opacity-60',
                  // Arc / curved drop zone
                  'bg-gradient-to-l from-red-500/8 to-transparent',
                  'rounded-l-[999px]',
                )}
              />

              {/* “Belly” highlight: stronger in vertical middle, fades on top/bottom */}
              <div
                className={cn(
                  'absolute inset-y-0 left-0 rounded-r-[999px]',
                  isSmallScreen ? 'w-3.5' : 'w-16',
                  "bg-[radial-gradient(65%_45%_at_50%_50%,rgba(239,68,68,0.16)_0%,rgba(239,68,68,0.08)_45%,rgba(239,68,68,0)_78%)]",
                  isOverDeleteZone ? 'opacity-100' : 'opacity-70',
                )}
              />
              <div
                className={cn(
                  'absolute inset-y-0 right-0 rounded-l-[999px]',
                  isSmallScreen ? 'w-[22px]' : 'w-16',
                  "bg-[radial-gradient(65%_45%_at_50%_50%,rgba(239,68,68,0.16)_0%,rgba(239,68,68,0.08)_45%,rgba(239,68,68,0)_78%)]",
                  isOverDeleteZone ? 'opacity-100' : 'opacity-70',
                )}
              />
            </div>
          )}

        <ResponsiveGridLayout
          className="dashboard-grid"
          width={width}
          layouts={layouts as ResponsiveLayouts}
          breakpoints={BREAKPOINTS}
          cols={COLS}
          compactor={denseDashboardCompactor}
          rowHeight={80}
          margin={gridMargin}
          containerPadding={gridContainerPadding}
          dragConfig={{
            enabled: isEditing || pointerFine,
            handle: '.widget-drag-handle',
            bounded: false,
            threshold: 3,
          }}
          resizeConfig={{ enabled: isEditing || pointerFine, handles: ['se'] }}
          onLayoutChange={handleLayoutChange}
          autoSize
          onDragStart={(_layout, item, _newItem, _placeholder, e) => {
            if (!item) return
            setDraggingId(item.i)
            const clientX =
              (e as MouseEvent).clientX ??
              (e as TouchEvent).touches?.[0]?.clientX ??
              (e as TouchEvent).changedTouches?.[0]?.clientX ??
              0
            lastClientXRef.current = clientX
            setIsOverDeleteZone(computeIsInDeleteZone(clientX))
          }}
          onDrag={(_layout, _oldItem, _newItem, _placeholder, e) => {
            const clientX =
              (e as MouseEvent).clientX ??
              (e as TouchEvent).touches?.[0]?.clientX ??
              (e as TouchEvent).changedTouches?.[0]?.clientX ??
              0
            lastClientXRef.current = clientX
            setIsOverDeleteZone(computeIsInDeleteZone(clientX))
          }}
          onDragStop={() => {
            // For gesture editing: exit after drop
            if (!pointerFine) setEditing(false)
            const shouldDelete =
              draggingId && computeIsInDeleteZone(lastClientXRef.current)
            if (shouldDelete) {
              removeWidget(draggingId)
            }
            setDraggingId(null)
            setIsOverDeleteZone(false)
          }}
          onResizeStop={() => {
            if (!pointerFine) setEditing(false)
          }}
        >
          {widgets.map((widget) => (
            <div key={widget.id}>
              <div
                className={cn(
                  'group relative h-full overflow-hidden rounded-[2rem] transition-all duration-200',
                  isEditing && 'ring-2 ring-blue-200/60 shadow-lg',
                )}
                onPointerDown={(e) => {
                  // Long-press to enter "edit" (touch/trackpad/mobile)
                  // Desktop users can just click+drag; touch needs long-press to avoid accidental drags while scrolling.
                  if (e.pointerType === 'touch') {
                    setPressingId(widget.id)
                    longPressTimerRef.t = window.setTimeout(() => {
                      setEditing(true)
                      clearLongPress()
                    }, 260)
                  }
                }}
                onPointerUp={clearLongPress}
                onPointerCancel={clearLongPress}
                onPointerLeave={clearLongPress}
              >
                {/* Drag handle: top-right so it doesn’t sit on the title (usually top-left). */}
                <div className="widget-drag-handle absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200/50 bg-white/90 shadow-sm backdrop-blur-sm opacity-0 transition-opacity group-hover:opacity-100 cursor-grab active:cursor-grabbing">
                  <GripVertical className="h-4 w-4 text-gray-400" />
                </div>

                {pressingId === widget.id && (
                  <div className="absolute inset-0 z-20 grid place-items-center bg-white/30 backdrop-blur-[2px]">
                    <div className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm">
                      <GripVertical className="h-4 w-4 text-gray-500" />
                      Déplacer
                    </div>
                  </div>
                )}
                <div className={cn('h-full overflow-y-auto', isEditing && 'pointer-events-none')}>
                  {renderWidgetContent(widget.type)}
                </div>
              </div>
            </div>
          ))}
        </ResponsiveGridLayout>
        </>
      )}

      <DashboardWidgetLibraryModal
        open={isLibraryOpen}
        onClose={closeLibrary}
        onAddWidget={addWidget}
        activeWidgetTypes={activeWidgetTypes}
      />
    </div>
  )
}
