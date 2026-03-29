import { Mail } from 'lucide-react'

export function VerifyEmailContent() {
  return (
    <div className="text-center">
      <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#007AFF]/10">
        <Mail className="h-6 w-6 text-[#007AFF]" strokeWidth={1.5} />
      </div>

      <h1 className="mb-2 text-2xl font-bold text-gray-900">Vérifiez votre boîte mail</h1>
      <p className="mx-auto max-w-xs text-sm text-[#64748B]">
        Un email de vérification a été envoyé à votre adresse. Cliquez sur le lien dans
        l&apos;email pour activer votre compte.
      </p>

      <p className="mt-8 text-sm text-[#64748B]">
        Vous n&apos;avez pas reçu l&apos;email ?{' '}
        <a href="/register" className="font-semibold text-[#007AFF] hover:underline">
          Recommencer l&apos;inscription
        </a>
      </p>
    </div>
  )
}
