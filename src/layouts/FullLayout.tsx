import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { filtersQuery } from '../api/queries'
import { AccountMenu } from '../components/AccountMenu'
import { Logo } from '../components/Logo'
import { MiniCart } from '../components/MiniCart'
import { SearchBar } from '../components/SearchBar'

export function FullLayout({ children }: { children: ReactNode }) {
  const { data: filters } = useQuery(filtersQuery)

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="relative z-20 bg-nav">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
          <Logo />
          <div className="order-last w-full sm:order-none sm:w-auto sm:max-w-md sm:flex-1">
            <SearchBar />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <MiniCart />
            <AccountMenu />
          </div>
        </div>
        <nav aria-label="Categories" className="bg-deep/40">
          <div className="mx-auto flex max-w-6xl gap-6 overflow-x-auto px-4 py-2.5 font-semibold whitespace-nowrap">
            <Link to="/store" className="hover:text-accent">
              All products
            </Link>
            {filters?.types.map((type) => (
              <Link key={type.value} to={`/store?type=${type.value}`} className="hover:text-accent">
                {type.name}
              </Link>
            ))}
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 bg-deep px-4 py-6 text-center text-xs text-muted">
        Abene is a demo project. No real money or keys are involved.
      </footer>
    </div>
  )
}
