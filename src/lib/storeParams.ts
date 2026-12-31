const LISTS = ['type', 'platform', 'region'] as const
export type ListParam = (typeof LISTS)[number]

const KNOWN = [...LISTS, 'min_price', 'max_price', 'q', 'sort', 'period']

/** The store URL uses the API's own parameter names. Anything else, such as utm tags, isn't sent. */
export function apiParams(url: URLSearchParams): string {
  const params = new URLSearchParams()
  for (const name of KNOWN) {
    const value = url.get(name)?.trim()
    if (value) params.set(name, value)
  }
  return params.toString()
}

export function listValues(url: URLSearchParams, name: ListParam): string[] {
  return (url.get(name) ?? '').split(',').filter(Boolean)
}

export function toggleValue(url: URLSearchParams, name: ListParam, value: string): URLSearchParams {
  const values = listValues(url, name)
  const next = values.includes(value) ? values.filter((other) => other !== value) : [...values, value]
  return withParams(url, { [name]: next.join(',') })
}

/** An empty or null value removes the parameter. */
export function withParams(url: URLSearchParams, changes: Record<string, string | null>): URLSearchParams {
  const next = new URLSearchParams(url)
  for (const [name, value] of Object.entries(changes)) {
    if (value) next.set(name, value)
    else next.delete(name)
  }
  // The API refuses relevance without a search.
  if (!next.get('q') && next.get('sort') === 'relevance') next.delete('sort')
  return next
}
