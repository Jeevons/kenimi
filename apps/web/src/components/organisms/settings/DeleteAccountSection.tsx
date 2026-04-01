'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

function DeleteAccountModal({ onClose }: { onClose: () => void }) {
  const [confirmation, setConfirmation] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  const isConfirmed = confirmation === 'SUPPRIMER'

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement
    dialogRef.current?.focus()

    return () => {
      previousFocusRef.current?.focus()
    }
  }, [])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
        return
      }

      if (e.key !== 'Tab' || !dialogRef.current) return

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (!first || !last) return

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    },
    [onClose]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  const handleDelete = async () => {
    if (!isConfirmed || isLoading) return
    setIsLoading(true)
    setError(null)
    try {
      const { error: deleteError } = await authClient.deleteUser({ callbackURL: '/login' })
      if (deleteError) {
        setError('Une erreur est survenue. Veuillez réessayer.')
        return
      }
      router.push('/login')
    } catch {
      setError('Une erreur est survenue. Veuillez réessayer.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        tabIndex={-1}
        className="relative w-full max-w-lg max-h-[min(90dvh,720px)] overflow-y-auto rounded-2xl bg-white p-4 shadow-xl outline-none sm:space-y-6 sm:p-8 space-y-5"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-red-50">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <h2 id="delete-dialog-title" className="text-lg font-bold text-gray-900">Supprimer le compte</h2>
        </div>

        <p className="text-sm text-[#64748B] leading-relaxed">
          Cette action est <strong className="text-gray-900">irréversible</strong>. Toutes vos données,
          patients, séances et préférences seront définitivement supprimées.
        </p>

        <div className="space-y-2">
          <label htmlFor="deleteConfirmation" className="text-sm font-medium text-gray-700">
            Tapez <span className="font-mono font-bold text-red-600">SUPPRIMER</span> pour confirmer
          </label>
          <input
            id="deleteConfirmation"
            type="text"
            value={confirmation}
            onChange={(e) => { setConfirmation(e.target.value); setError(null) }}
            disabled={isLoading}
            placeholder="SUPPRIMER"
            className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-900 font-mono outline-none transition-colors focus:border-red-400 focus:ring-2 focus:ring-red-400/20 disabled:opacity-60"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600" role="alert">{error}</p>
        )}

        <div className="flex min-w-0 flex-col gap-2 pt-2 sm:flex-row sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="min-h-11 w-full rounded-full border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition-all hover:bg-gray-50 disabled:opacity-60 sm:flex-1"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={!isConfirmed || isLoading}
            className="min-h-11 w-full rounded-full bg-red-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(239,68,68,0.30)] transition-all hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none sm:flex-1"
          >
            {isLoading ? 'Suppression...' : 'Supprimer définitivement'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function DeleteAccountSection() {
  const [showModal, setShowModal] = useState(false)

  return (
    <>
      <p className="text-sm text-[#64748B] mb-6">
        La suppression de votre compte est irréversible. Toutes vos données seront définitivement effacées.
      </p>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="flex w-full max-w-full min-w-0 items-center justify-center gap-2 rounded-full border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-500 transition-all hover:border-red-300 hover:bg-red-50 sm:w-auto sm:justify-start sm:px-5"
      >
        <Trash2 className="w-4 h-4" />
        Supprimer mon compte
      </button>

      {showModal && <DeleteAccountModal onClose={() => setShowModal(false)} />}
    </>
  )
}

