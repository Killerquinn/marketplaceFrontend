import { useState, type FormEvent, type ReactNode } from 'react'
import type { CatalogFilters, Option } from '../api/types'
import { parseEuros } from '../lib/format'
import { listValues, toggleValue, withParams, type ListParam } from '../lib/storeParams'

interface Props {
  filters: CatalogFilters
  params: URLSearchParams
  onChange: (params: URLSearchParams) => void
}

export function StoreFilters({ filters, params, onChange }: Props) {
  const list = (name: ListParam, options: Option[]) => (
    <ul className="flex flex-col gap-3">
      {options.map((option) => (
        <li key={option.value}>
          <label className="flex cursor-pointer items-center gap-3 font-semibold">
            <input
              type="checkbox"
              className="size-4 accent-accent"
              checked={listValues(params, name).includes(option.value)}
              onChange={() => onChange(toggleValue(params, name, option.value))}
            />
            {option.name}
          </label>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="divide-y divide-page bg-raised">
      <Group title="Price range (EUR)">
        <PriceRange
          key={`${params.get('min_price')}-${params.get('max_price')}`}
          filters={filters}
          params={params}
          onChange={onChange}
        />
      </Group>
      <Group title="Product type">{list('type', filters.types)}</Group>
      <Group title="Platforms">{list('platform', filters.platforms)}</Group>
      <Group title="Regions">
        {list('region', filters.regions)}
        <p className="mt-3 text-xs text-muted">Global keys work everywhere, so they are always included.</p>
      </Group>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="p-4">
      <legend className="float-left mb-3 w-full font-bold">{title}</legend>
      <div className="clear-both">{children}</div>
    </fieldset>
  )
}

function PriceRange({ filters, params, onChange }: Props) {
  const inEuros = (name: string) => {
    const cents = Number(params.get(name))
    return cents > 0 ? String(cents / 100) : ''
  }
  const [min, setMin] = useState(inEuros('min_price'))
  const [max, setMax] = useState(inEuros('max_price'))
  const [error, setError] = useState('')

  function apply(event: FormEvent) {
    event.preventDefault()
    const from = min.trim() ? parseEuros(min) : undefined
    const to = max.trim() ? parseEuros(max) : undefined
    if (from === null || to === null) return setError('Enter a price such as 12.50')
    if (from !== undefined && to !== undefined && from > to) return setError('The first price must be the lower one')
    setError('')
    onChange(withParams(params, { min_price: from?.toString() ?? null, max_price: to?.toString() ?? null }))
  }

  const input = 'h-9 w-full min-w-0 bg-page px-2 text-base font-semibold placeholder:text-muted/60 sm:text-sm'
  return (
    <form onSubmit={apply} className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <input
          className={input}
          inputMode="decimal"
          aria-label="Lowest price"
          placeholder={String(filters.min_price_cents / 100)}
          value={min}
          onChange={(event) => setMin(event.target.value)}
        />
        <span aria-hidden>-</span>
        <input
          className={input}
          inputMode="decimal"
          aria-label="Highest price"
          placeholder={String(filters.max_price_cents / 100)}
          value={max}
          onChange={(event) => setMax(event.target.value)}
        />
      </div>
      {error && <p className="text-xs font-semibold text-danger">{error}</p>}
      <button type="submit" className="border border-white/60 py-1.5 text-xs font-bold hover:bg-white hover:text-deep">
        Apply price
      </button>
    </form>
  )
}
