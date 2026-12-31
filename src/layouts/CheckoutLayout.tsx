import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '../components/Logo'

const steps = ['Cart', 'Payment', 'Get your product']

/** step is the current one, counted from 1. */
export function CheckoutLayout({ step, children }: { step: number; children: ReactNode }) {
  return (
    <div className="min-h-dvh pb-16">
      <header className="bg-nav">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-4 sm:gap-10">
          <Logo />
          <ol className="flex flex-1 items-center gap-2 sm:gap-3">
            {steps.map((name, i) => {
              const done = i + 1 < step
              const current = i + 1 === step
              return (
                <li
                  key={name}
                  aria-current={current ? 'step' : undefined}
                  className={`flex items-center gap-2 font-semibold ${i > 0 ? 'flex-1' : ''} ${current ? 'text-region' : done ? '' : 'text-white/40'}`}
                >
                  {i > 0 && <span className={`h-px flex-1 ${done || current ? 'bg-step' : 'bg-white/20'}`} />}
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs ${
                      current ? 'bg-step text-white' : done ? 'border border-step text-step' : 'bg-white/15'
                    }`}
                  >
                    {done ? <Check size={14} aria-hidden /> : i + 1}
                  </span>
                  <span className="max-sm:sr-only">{name}</span>
                </li>
              )
            })}
          </ol>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-8">{children}</main>
    </div>
  )
}
