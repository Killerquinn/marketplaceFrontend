import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { SlidersHorizontal, X } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { catalogQuery, filtersQuery } from '../api/queries'
import type { CatalogFilters } from '../api/types'
import { ProductGrid } from '../components/ProductCard'
import { StoreFilters } from '../components/StoreFilters'
import { Button, ErrorMessage, Loading, Message } from '../components/ui'
import { FullLayout } from '../layouts/FullLayout'
import { money } from '../lib/format'
import { apiParams, listValues, toggleValue, withParams, type ListParam } from '../lib/storeParams'

const sorts = [
  { value: 'popular', name: 'Most popular' },
  { value: 'newest', name: 'Newest' },
  { value: 'price_asc', name: 'Price: low to high' },
  { value: 'price_desc', name: 'Price: high to low' },
  { value: 'discount', name: 'Biggest discount' },
]

export function StorePage() {
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { data: filters } = useQuery(filtersQuery)
  const catalog = useInfiniteQuery({ ...catalogQuery(apiParams(params)), placeholderData: keepPreviousData })

  const q = params.get('q')
  const products = catalog.data?.pages.flatMap((page) => page.products ?? []) ?? []
  const total = catalog.data?.pages[0]?.total
  // Without flushSync a ticked checkbox flashes back until the URL has changed.
  const change = (next: URLSearchParams) => setParams(next, { preventScrollReset: true, flushSync: true })
  const chips = activeChips(params, filters)

  return (
    <FullLayout>
      <title>{q ? `${q} - Abene` : 'Store - Abene'}</title>
      <div className="mx-auto max-w-6xl px-4 py-6">
        <h1 className="mb-5 text-2xl">{q ? `Results for "${q}"` : 'All products'}</h1>
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          <aside className="shrink-0 md:w-56">
            <Button look="outline" className="w-full md:hidden" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
              <SlidersHorizontal size={16} aria-hidden /> Filters
            </Button>
            <div className={`mt-3 md:mt-0 md:block ${filtersOpen ? '' : 'hidden'}`}>
              {filters && <StoreFilters filters={filters} params={params} onChange={change} />}
            </div>
          </aside>

          <section className="min-w-0 flex-1" aria-label="Products">
            {chips.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-2">
                {chips.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    aria-label={`Remove filter ${chip.label}`}
                    className="flex items-center gap-2 rounded-full bg-section px-3 py-1.5 font-semibold hover:bg-deep"
                    onClick={() => change(chip.without)}
                  >
                    {chip.label} <X size={14} aria-hidden />
                  </button>
                ))}
                <button type="button" className="px-1 font-semibold text-accent hover:underline" onClick={() => change(new URLSearchParams())}>
                  Clear all
                </button>
              </div>
            )}
            <div className="mb-4 flex items-center justify-between gap-3">
              <span>
                {total !== undefined && (
                  <>
                    Results found: <b>{total}</b>
                  </>
                )}
              </span>
              <select
                aria-label="Sort by"
                className="bg-page py-1 font-bold"
                value={params.get('sort') ?? (q ? 'relevance' : 'popular')}
                onChange={(event) => change(withParams(params, { sort: event.target.value, period: null }))}
              >
                {q && <option value="relevance">Most relevant</option>}
                {sorts.map((sort) => (
                  <option key={sort.value} value={sort.value}>
                    {sort.name}
                  </option>
                ))}
              </select>
            </div>

            {catalog.isPending ? (
              <Loading />
            ) : catalog.isError && products.length === 0 ? (
              <ErrorMessage error={catalog.error} onRetry={() => void catalog.refetch()} />
            ) : products.length === 0 ? (
              <Message title="Nothing found" text="Try another name or remove some filters.">
                <Button onClick={() => change(new URLSearchParams())}>Show all products</Button>
              </Message>
            ) : (
              <>
                <ProductGrid products={products} className={catalog.isPlaceholderData ? 'opacity-50' : ''} />
                {catalog.hasNextPage && (
                  <div className="mt-8 text-center">
                    <Button look="outline" busy={catalog.isFetchingNextPage} onClick={() => void catalog.fetchNextPage()}>
                      Load more
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </FullLayout>
  )
}

function activeChips(params: URLSearchParams, filters: CatalogFilters | undefined) {
  const chips: { label: string; without: URLSearchParams }[] = []
  const add = (label: string, without: URLSearchParams) => chips.push({ label, without })

  const q = params.get('q')
  if (q) add(`Text: ${q}`, withParams(params, { q: null }))

  const options = { type: filters?.types, platform: filters?.platforms, region: filters?.regions }
  for (const name of Object.keys(options) as ListParam[]) {
    for (const value of listValues(params, name)) {
      add(options[name]?.find((option) => option.value === value)?.name ?? value, toggleValue(params, name, value))
    }
  }

  for (const [name, word] of [['min_price', 'From'], ['max_price', 'Up to']] as const) {
    const value = params.get(name)
    if (value) add(`${word} ${/^\d+$/.test(value) ? money(Number(value)) : value}`, withParams(params, { [name]: null }))
  }
  return chips
}
