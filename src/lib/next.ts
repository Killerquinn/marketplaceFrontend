/** Allows only paths of this site, so ?next= can't send the user to another one. */
export function safeNext(next: string | null): string {
  if (!next) return '/'
  const url = URL.canParse(next, location.origin) ? new URL(next, location.origin) : null
  if (!next.startsWith('/') || url?.origin !== location.origin) return '/'
  return url.pathname + url.search
}

export function loginPath(next: string): string {
  return `/login?next=${encodeURIComponent(next)}`
}
