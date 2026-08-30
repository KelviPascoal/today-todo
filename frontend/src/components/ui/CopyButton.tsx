import { useState } from 'react'
import { Button } from './Button'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

interface CopyButtonProps {
  getText: () => string
  label?: string
  copiedLabel?: string
  variant?: Variant
  className?: string
}

/** Copies `getText()` to the clipboard via the native Clipboard API and briefly confirms it. */
export function CopyButton({
  getText,
  label = 'Copiar',
  copiedLabel = 'Copiado!',
  variant = 'secondary',
  className,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false)

  async function handleClick() {
    try {
      await navigator.clipboard.writeText(getText())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard API can be unavailable (permissions, insecure context) — fail silently.
    }
  }

  return (
    <Button type="button" variant={variant} onClick={handleClick} className={className}>
      {copied ? `✓ ${copiedLabel}` : label}
    </Button>
  )
}
