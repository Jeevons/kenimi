import {
  bottom,
  cloneLayoutItem,
  collides,
  getStatics,
  sortLayoutItemsByRowCol,
} from 'react-grid-layout/core'
import type { Compactor, Layout, LayoutItem } from 'react-grid-layout'

/**
 * Packs widgets into the first free (y, then x) slot so partial-width cards share a row
 * when there is room (e.g. trial beside stats). Uses the same reading order as the
 * built-in vertical compactor so user-arranged priority stays intuitive.
 *
 * `type` must stay `"vertical"` so react-grid-layout’s drag collision logic matches
 * the default grid behavior.
 */
export const denseDashboardCompactor: Compactor = {
  type: 'vertical',
  allowOverlap: false,

  compact(layout: Layout, cols: number): LayoutItem[] {
    const statics = getStatics(layout as LayoutItem[])
    const placed: LayoutItem[] = statics.map((s) => cloneLayoutItem(s))
    const movable = (layout as LayoutItem[]).filter((l) => !l.static)
    const sorted = sortLayoutItemsByRowCol(movable)

    const maxH = movable.reduce((m, l) => Math.max(m, l.h), 1)
    const scanYMax = bottom(layout as LayoutItem[]) + maxH + cols + 8

    const firstFit = (item: LayoutItem): { x: number; y: number } => {
      const w = item.w
      const h = item.h
      for (let y = 0; y <= scanYMax; y++) {
        for (let x = 0; x <= cols - w; x++) {
          const candidate: LayoutItem = { ...item, x, y, i: item.i, w, h }
          if (!placed.some((p) => collides(candidate, p))) {
            return { x, y }
          }
        }
      }
      return { x: Math.max(0, item.x), y: Math.max(0, item.y) }
    }

    const out: LayoutItem[] = new Array(layout.length)

    for (const sortedItem of sorted) {
      const l = cloneLayoutItem(sortedItem)
      const pos = firstFit(l)
      l.x = pos.x
      l.y = pos.y
      placed.push(l)
      out[layout.indexOf(sortedItem)] = l
      l.moved = false
    }

    for (let i = 0; i < layout.length; i++) {
      const item = layout[i]
      if (item?.static) {
        const copy = cloneLayoutItem(item)
        copy.moved = false
        out[i] = copy
      }
    }

    return out
  },
}
