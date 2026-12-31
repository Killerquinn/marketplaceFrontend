import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { sentence } from '../lib/toast'

const base = 'inline-flex items-center justify-center gap-2 rounded-xs px-5 py-2.5 text-center text-sm font-bold transition-colors'
const styles = {
  primary: `${base} bg-accent text-deep hover:bg-accent-hover disabled:opacity-50 disabled:hover:bg-accent`,
  outline: `${base} border border-white/70 hover:bg-white hover:text-deep disabled:pointer-events-none disabled:opacity-50`,
}
type Look = keyof typeof styles

export function Button({
  look = 'primary',
  busy = false,
  className = '',
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look; busy?: boolean }) {
  return (
    <button type="button" className={`${styles[look]} ${className}`} disabled={disabled || busy} {...rest}>
      {busy && <LoaderCircle size={16} className="animate-spin" aria-hidden />}
      {children}
    </button>
  )
}

export function ButtonLink({ look = 'primary', className = '', to, onClick, children }: {
  look?: Look
  className?: string
  to: string
  onClick?: () => void
  children: ReactNode
}) {
  return (
    <Link to={to} onClick={onClick} className={`${styles[look]} ${className}`}>
      {children}
    </Link>
  )
}

export function Loading() {
  return (
    <div role="status" className="flex justify-center py-24">
      <LoaderCircle size={36} className="animate-spin text-accent" aria-hidden />
      <span className="sr-only">Loading</span>
    </div>
  )
}

export function Message({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-20 text-center">
      <h1 className="text-2xl">{title}</h1>
      {text && <p className="leading-relaxed text-muted">{text}</p>}
      {children}
    </div>
  )
}

export function ErrorMessage({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <Message title="This didn't load" text={sentence(error.message)}>
      <Button onClick={onRetry}>Try again</Button>
    </Message>
  )
}
