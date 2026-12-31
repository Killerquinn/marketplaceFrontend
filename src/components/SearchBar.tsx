import { Search, X } from 'lucide-react'
import { useRef, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'

export function SearchBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const input = useRef<HTMLInputElement>(null)
  const current = pathname === '/store' ? (params.get('q') ?? '') : ''

  function submit(event: FormEvent) {
    event.preventDefault()
    const q = input.current?.value.trim()
    navigate(q ? `/store?${new URLSearchParams({ q })}` : '/store')
  }

  return (
    <form role="search" onSubmit={submit} className="flex h-12 w-full items-center border border-white/50 focus-within:border-white">
      <button type="submit" aria-label="Search" className="px-3">
        <Search size={20} />
      </button>
      <input
        ref={input}
        key={current} // the text follows the URL
        defaultValue={current}
        type="text"
        maxLength={100}
        aria-label="Search products"
        placeholder="Search for games, top-ups and more"
        className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold outline-none placeholder:text-muted sm:text-sm"
      />
      {current && (
        <button type="button" aria-label="Clear search" className="px-3" onClick={() => navigate('/store')}>
          <X size={18} />
        </button>
      )}
    </form>
  )
}
