import type { ReactNode } from 'react'
import { Logo } from '../components/Logo'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-deep">
      <header className="p-5">
        <Logo />
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-10 px-4 pb-24 md:flex-row md:justify-between">
        <p className="text-4xl leading-tight font-bold md:text-6xl">
          Your next game
          <br />
          is one key away.
        </p>
        <div className="w-full max-w-sm shrink-0 bg-page p-7">{children}</div>
      </main>
    </div>
  )
}
