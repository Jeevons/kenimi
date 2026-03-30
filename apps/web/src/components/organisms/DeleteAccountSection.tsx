'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

function DeleteAccountModal({ onClose }: { onClose: () => void }) {
  const [confirmation, setConfirmation] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const isConfirmed = confirmation === 'SUPPRIMER'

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
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-xl max-w-lg w-full p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-red-50">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <h2 className="text-lg font-bold text-gray-900">Supprimer le compte</h2>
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
          <p className="text-sm text-red-600">{error}</p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1 rounded-full border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all disabled:opacity-60"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={!isConfirmed || isLoading}
            className="flex-1 rounded-full bg-red-500 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(239,68,68,0.30)] transition-all hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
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
        className="flex items-center gap-2 rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-500 hover:bg-red-50 hover:border-red-300 transition-all"
      >
        <Trash2 className="w-4 h-4" />
        Supprimer mon compte
      </button>

      {showModal && <DeleteAccountModal onClose={() => setShowModal(false)} />}
    </>
  )
}
