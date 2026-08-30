import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-accent text-white hover:opacity-90 focus-visible:outline-accent',
  secondary:
    'bg-surface border border-border text-ink hover:bg-surface-muted focus-visible:outline-accent',
  ghost:
    'text-ink-muted hover:bg-surface-muted hover:text-ink focus-visible:outline-accent',
  danger:
    'text-danger hover:bg-danger-soft focus-visible:outline-danger',
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-control px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  )
}
