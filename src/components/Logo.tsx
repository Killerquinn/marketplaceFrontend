import { Link } from 'react-router'

export function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 text-2xl font-extrabold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <path d="M16 2 30 28h-8l-6-12-6 12H2z" fill="var(--color-accent)" />
        <circle cx="16" cy="25" r="3.5" fill="var(--color-step)" />
      </svg>
      abene
    </Link>
  )
}
