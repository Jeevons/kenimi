export default function VerifyEmailPage() {
  return (
    <div className="rounded-2xl border bg-card p-8 shadow-sm text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
        <svg
          className="h-6 w-6 text-primary"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      </div>
      <h1 className="mb-2 text-xl font-bold">Vérifiez votre boîte mail</h1>
      <p className="text-sm text-muted-foreground">
        Un email de vérification a été envoyé à votre adresse. Cliquez sur le lien
        dans l&apos;email pour activer votre compte.
      </p>
      <p className="mt-4 text-xs text-muted-foreground">
        Vous n&apos;avez pas reçu l&apos;email ?{' '}
        <a href="/register" className="underline hover:text-foreground">
          Recommencer l&apos;inscription
        </a>
      </p>
    </div>
  )
}
