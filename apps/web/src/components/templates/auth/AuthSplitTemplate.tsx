import { glassFormPanel } from '@/lib/design-tokens'

interface AuthSplitTemplateProps {
  children: React.ReactNode
  rightPanel: React.ReactNode
}

export function AuthSplitTemplate({ children, rightPanel }: AuthSplitTemplateProps) {
  return (
    <div className="flex h-screen overflow-hidden">
      {/* Left panel — scrollable si contenu dépasse */}
      <div className="relative flex w-full flex-col justify-center overflow-hidden px-6 py-12 md:px-12 lg:w-1/2 lg:px-16">
        {/* Atmospheric orbs */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#007AFF]/10 blur-[90px]" />
        <div className="pointer-events-none absolute -bottom-24 -right-12 h-72 w-72 rounded-full bg-[#007AFF]/6 blur-[90px]" />

        {/* Glass card */}
        <div className={`relative mx-auto w-full max-w-md p-8 md:p-10 ${glassFormPanel}`}>
          {children}
        </div>
      </div>

      {/* Right panel — fixe, ne scroll pas */}
      <div className="hidden flex-shrink-0 p-4 lg:block lg:w-1/2">{rightPanel}</div>
    </div>
  )
}

