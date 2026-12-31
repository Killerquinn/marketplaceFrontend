import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { showToast } from '../lib/toast'

export function KeyBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast("Your browser didn't allow copying, select the key instead", 'error')
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 border border-dashed border-accent bg-deep py-2 pr-2 pl-4">
      <code data-testid="key" className="min-w-0 text-base font-bold tracking-wider break-all">
        {code}
      </code>
      <button
        type="button"
        className="flex shrink-0 items-center gap-2 rounded-xs bg-accent px-3 py-2 text-xs font-bold text-deep hover:bg-accent-hover"
        onClick={() => void copy()}
      >
        {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
        {copied ? 'Copied' : 'Copy key'}
      </button>
    </div>
  )
}
