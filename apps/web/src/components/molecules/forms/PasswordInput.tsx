'use client'

import { useState } from 'react'
import { Eye, EyeClosed } from 'lucide-react'
import { inputBase } from '@/lib/design-tokens'

interface PasswordInputProps {
  id: string
  placeholder?: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  disabled?: boolean
}

export function PasswordInput({ id, placeholder, value, onChange, disabled }: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative min-w-0 max-w-full">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`${inputBase} pr-10`}
      />
      <button
        type="button"
        aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        onClick={() => setVisible((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] disabled:pointer-events-none"
        disabled={disabled}
      >
        {visible ? <Eye className="h-4 w-4" /> : <EyeClosed className="h-4 w-4" />}
      </button>
    </div>
  )
}

