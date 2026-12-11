import { useState } from 'react'
import { Button } from '@/ui/Button'

/** A secret the relay will never show again, with a copy button and a plain warning. */
export function SecretNotice({ label, secret }: { label: string; secret: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div
      role="status"
      className="flex flex-col gap-3 rounded-sheet border border-warn/40 bg-warn-soft/60 p-4"
    >
      <p className="text-sm">
        <span className="font-medium">{label}</span> Copy it now: the relay will not show it again.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-control bg-sheet px-3 py-2 font-mono text-[13px]">
          {secret}
        </code>
        <Button
          onClick={() =>
            void navigator.clipboard?.writeText(secret).then(
              () => setCopied(true),
              () => setCopied(false),
            )
          }
        >
          {copied ? 'Copied' : 'Copy'}
        </Button>
      </div>
    </div>
  )
}
