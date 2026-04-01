'use client'

import { useRef, KeyboardEvent, ClipboardEvent, ChangeEvent } from 'react'

interface OtpInputProps {
  length?: number
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  state?: 'idle' | 'loading' | 'success' | 'error'
}

export function OtpInput({ length = 6, value, onChange, disabled, state = 'idle' }: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const digits = value.padEnd(length, '').split('').slice(0, length)

  const inputClass = [
    `h-14 w-11 rounded-xl border text-center text-xl font-bold transition-all focus:outline-none focus:ring-0 ${state !== 'success' ? 'disabled:opacity-70' : ''}`,
    state === 'success'
      ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
      : state === 'error'
        ? 'border-red-300 bg-red-50 text-red-700'
        : state === 'loading'
          ? 'border-[#007AFF]/40 bg-white/10 text-gray-900'
          : 'border-gray-200/50 bg-white/10 text-gray-900 focus:border-[#007AFF]/60',
  ].join(' ')

  const handleChange = (index: number, e: ChangeEvent<HTMLInputElement>) => {
    const char = e.target.value.slice(-1)
    if (char !== '' && !/^[0-9]$/.test(char)) return

    const next = [...digits]
    next[index] = char
    onChange(next.join('').trimEnd())

    if (char && index < length - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        const next = [...digits]
        next[index - 1] = ''
        onChange(next.join('').trimEnd())
        inputRefs.current[index - 1]?.focus()
      }
    }
    if (e.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < length - 1) inputRefs.current[index + 1]?.focus()
  }

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pasted = e.clipboardData
      .getData('text')
      .replace(/[^0-9]/g, '')
      .slice(0, length)
    onChange(pasted)
    const focusIndex = Math.min(pasted.length, length - 1)
    inputRefs.current[focusIndex]?.focus()
  }

  return (
    <div role="group" aria-label="Code de vérification" className="flex justify-center gap-2.5">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            inputRefs.current[i] = el
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digits[i] ?? ''}
          aria-label={`Chiffre ${i + 1} sur ${length}`}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          disabled={disabled}
          autoComplete="one-time-code"
          className={inputClass}
        />
      ))}
    </div>
  )
}

