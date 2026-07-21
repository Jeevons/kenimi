'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { LogOut } from 'lucide-react'

interface LogoutButtonProps {
  className?: string
  variant?: 'text' | 'icon' | 'full'
}

export function LogoutButton({ className = '', variant = 'full' }: LogoutButtonProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleLogout = async () => {
    setIsLoading(true)
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            setIsLoading(false)
            router.push('/login')
          },
        },
      })
    } catch {
      setIsLoading(false)
    }
  }

  const baseClasses = "flex items-center justify-center transition-colors disabled:opacity-50"
  let variantClasses = ""
  
  if (variant === 'full') {
    variantClasses = "gap-2 rounded-xl px-4 py-2 hover:bg-red-50 text-red-600 font-medium"
  } else if (variant === 'icon') {
    variantClasses = "rounded-full p-2 hover:bg-red-50 text-red-600"
  } else if (variant === 'text') {
    variantClasses = "text-red-600 hover:text-red-700 font-medium"
  }

  return (
    <button
      onClick={handleLogout}
      disabled={isLoading}
      className={`${baseClasses} ${variantClasses} ${className}`}
      title="Se déconnecter"
    >
      {(variant === 'full' || variant === 'icon') && (
        <LogOut className={variant === 'icon' ? "h-5 w-5" : "h-4 w-4"} />
      )}
      {(variant === 'full' || variant === 'text') && (
        <span>{isLoading ? 'Déconnexion...' : 'Se déconnecter'}</span>
      )}
    </button>
  )
}

