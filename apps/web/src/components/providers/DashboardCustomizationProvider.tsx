'use client'

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react'

interface DashboardCustomizationContextValue {
  isLibraryOpen: boolean
  openLibrary: () => void
  closeLibrary: () => void
  isEditing: boolean
  setEditing: (value: boolean) => void
}

const DashboardCustomizationContext =
  createContext<DashboardCustomizationContextValue | null>(null)

export function DashboardCustomizationProvider({
  children,
}: {
  children: ReactNode
}) {
  const [isLibraryOpen, setIsLibraryOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  const openLibrary = useCallback(() => setIsLibraryOpen(true), [])
  const closeLibrary = useCallback(() => setIsLibraryOpen(false), [])
  const setEditing = useCallback((value: boolean) => setIsEditing(value), [])

  return (
    <DashboardCustomizationContext value={{ isLibraryOpen, openLibrary, closeLibrary, isEditing, setEditing }}>
      {children}
    </DashboardCustomizationContext>
  )
}

export function useDashboardCustomization() {
  const ctx = useContext(DashboardCustomizationContext)
  if (!ctx) {
    throw new Error(
      'useDashboardCustomization must be used within DashboardCustomizationProvider',
    )
  }
  return ctx
}
