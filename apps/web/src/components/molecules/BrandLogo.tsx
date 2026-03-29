interface BrandLogoProps {
  className?: string
  variant?: 'blue' | 'black' | 'white'
}

export function BrandLogo({ className, variant = 'blue' }: BrandLogoProps) {
  const src = `/brand/kenimi_logo_${variant}.svg`

  return (
    <div className={`flex items-center gap-2.5 ${className ?? ''}`}>
      <img src={src} alt="Kenimi logo" className="h-7 w-auto" />
      <span className="text-xl font-bold tracking-tight text-gray-900">Kenimi</span>
    </div>
  )
}
