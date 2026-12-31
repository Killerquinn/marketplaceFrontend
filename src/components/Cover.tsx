import { Gamepad2 } from 'lucide-react'
import { useState } from 'react'

/** Falls back to a placeholder: subscriptions have no cover, and an image link can break. */
export function Cover({ url, className = '' }: { url: string | null; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null)
  if (!url || broken === url) {
    return (
      <div className={`flex items-center justify-center bg-linear-to-br from-raised to-deep ${className}`}>
        <Gamepad2 className="size-1/3 text-white/40" aria-hidden />
      </div>
    )
  }
  return <img src={url} alt="" loading="lazy" className={`object-cover ${className}`} onError={() => setBroken(url)} />
}
