'use client'

import { useState, useEffect, useCallback } from 'react'
import { Loader2, Check } from 'lucide-react'
import { OtpInput } from '@/components/molecules/forms/OtpInput'
import { authClient } from '@/lib/auth-client'

const RESEND_COOLDOWN = 60

interface OtpVerificationFormProps {
  email: string
}

export function OtpVerificationForm({ email }: OtpVerificationFormProps) {
  const [otp, setOtp] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000)
    return () => clearInterval(timer)
  }, [cooldown])

  const handleVerify = useCallback(async (otpValue: string) => {
    if (otpValue.length < 6) return
    setError(null)
    setIsLoading(true)
    try {
      const [{ error }] = await Promise.all([
        authClient.emailOtp.verifyEmail({ email, otp: otpValue }),
        new Promise((r) => setTimeout(r, 800)),
      ])
      if (error) {
        const msg = error.message?.toLowerCase() ?? ''
        if (msg.includes('already verified') || msg.includes('email verified')) {
          setError(null)
          window.location.href = '/dashboard' // Force redirection propre
        } else {
          setError('Code invalide ou expiré. Vérifiez et réessayez.')
          setOtp('')
        }
        return
      }
      setIsSuccess(true)
      // On force le rechargement complet vers dashboard pour que le middleware 
      // et le serveur voient la session mise à jour (emailVerified: true)
      setTimeout(() => {
        window.location.href = '/dashboard'
      }, 1200)
    } catch {
      setError('Une erreur est survenue. Réessayez.')
    } finally {
      setIsLoading(false)
    }
  }, [email])

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    await handleVerify(otp)
  }

  const handleResend = useCallback(async () => {
    setError(null)
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({ email, type: 'email-verification' })
      if (error) {
        setError('Impossible de renvoyer le code. Réessayez.')
        return
      }
      setCooldown(RESEND_COOLDOWN)
      setOtp('')
    } catch {
      setError('Impossible de renvoyer le code. Réessayez.')
    }
  }, [email])

  // Auto-submit quand les 6 cases sont remplies
  useEffect(() => {
    if (otp.length === 6 && !isLoading && !isSuccess) {
      void handleVerify(otp)
    }
  }, [otp, isLoading, isSuccess, handleVerify])

  const otpState = isSuccess ? 'success' : isLoading ? 'loading' : error ? 'error' : 'idle'

  return (
    <div className="text-center">
      <h1 className="mb-1.5 text-2xl font-bold text-gray-900">Entrez votre code</h1>
      <p className="mb-8 text-sm text-[#64748B]">
        Code à 6 chiffres envoyé à{' '}
        <span className="font-semibold text-gray-900">{email}</span>
      </p>

      {error && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600">
          {error}
        </div>
      )}

      {isSuccess && (
        <div className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-700">
          Compte vérifié — redirection en cours...
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <OtpInput
          length={6}
          value={otp}
          onChange={setOtp}
          disabled={isLoading || isSuccess}
          state={otpState}
        />

        <button
          type="submit"
          disabled={isLoading || isSuccess || otp.length < 6}
          className={[
            `relative w-full rounded-full py-3 font-semibold text-white transition-all ${!isSuccess ? 'disabled:opacity-70' : ''}`,
            isSuccess
              ? 'bg-emerald-500 shadow-[0_4px_16px_rgba(16,185,129,0.35)]'
              : 'bg-[#007AFF] shadow-[0_4px_16px_rgba(0,122,255,0.30)] hover:bg-[#0066CC]',
          ].join(' ')}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Vérification...
            </span>
          ) : isSuccess ? (
            <span className="flex items-center justify-center gap-2">
              <Check className="h-4 w-4" strokeWidth={2.5} />
              Compte vérifié
            </span>
          ) : (
            'Vérifier mon compte'
          )}
        </button>
      </form>

      <p className="mt-6 text-sm text-[#64748B]">
        Vous n&apos;avez pas reçu le code ?{' '}
        {cooldown > 0 ? (
          <span className="text-gray-400">Renvoyer dans {cooldown}s</span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={isLoading || isSuccess}
            className="font-semibold text-[#007AFF] hover:underline disabled:pointer-events-none disabled:opacity-70"
          >
            Renvoyer
          </button>
        )}
      </p>
    </div>
  )
}

