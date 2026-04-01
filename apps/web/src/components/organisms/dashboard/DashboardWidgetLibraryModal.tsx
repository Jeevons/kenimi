'use client'

import {
  Activity,
  BarChart3,
  CalendarClock,
  Check,
  Plus,
  Timer,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Modal } from '@/components/ui/Modal'
import { WIDGET_REGISTRY, WIDGET_TYPES, type WidgetType } from './widget-registry'

interface DashboardWidgetLibraryModalProps {
  open: boolean
  onClose: () => void
  onAddWidget: (type: WidgetType) => void
  activeWidgetTypes: WidgetType[]
}

export function DashboardWidgetLibraryModal({
  open,
  onClose,
  onAddWidget,
  activeWidgetTypes,
}: DashboardWidgetLibraryModalProps) {
  const renderIcon = (type: WidgetType) => {
    switch (type) {
      case 'progression_1rm':
        return <Activity className="h-5 w-5 text-blue-600" />
      case 'recent_patients':
        return <Users className="h-5 w-5 text-indigo-600" />
      case 'trial_or_coming':
        return <Timer className="h-5 w-5 text-orange-600" />
      case 'stats':
        return <BarChart3 className="h-5 w-5 text-emerald-600" />
      case 'recent_sessions':
        return <CalendarClock className="h-5 w-5 text-violet-600" />
      default:
        return <Plus className="h-5 w-5 text-gray-600" />
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bibliothèque de widgets"
      className="md:max-w-2xl"
    >
      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {WIDGET_TYPES.map((type) => {
          const def = WIDGET_REGISTRY[type]
          const isActive = activeWidgetTypes.includes(type)

          return (
            <button
              key={type}
              type="button"
              onClick={() => {
                if (!isActive) onAddWidget(type)
              }}
              disabled={isActive}
              className={cn(
                'flex w-full items-center gap-3 rounded-2xl border p-3 sm:items-start sm:gap-4 sm:p-4 text-left transition-all',
                isActive
                  ? 'border-green-200 bg-green-50/50'
                  : 'border-gray-100 bg-white hover:border-gray-300 hover:shadow-sm',
              )}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gray-100 sm:mt-0.5">
                {renderIcon(type)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug text-gray-900">{def.label}</p>
                <p className="mt-0.5 text-xs leading-snug text-gray-500">{def.description}</p>
              </div>
              {isActive ? (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-green-100 sm:mt-0.5">
                  <Check className="h-4 w-4 text-green-600" />
                </div>
              ) : (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 sm:mt-0.5">
                  <Plus className="h-4 w-4 text-gray-500" />
                </div>
              )}
            </button>
          )
        })}
        </div>
      </div>
    </Modal>
  )
}
