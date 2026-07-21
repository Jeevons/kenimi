interface FormFieldProps {
  htmlFor: string
  label: string
  error?: string
  children: React.ReactNode
}

export function FormField({ htmlFor, label, error, children }: FormFieldProps) {
  return (
    <div className="min-w-0 max-w-full">
      <label
        id={`${htmlFor}-label`}
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}

