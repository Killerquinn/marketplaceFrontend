import { useSyncExternalStore } from 'react'
import type { ItemProduct } from '../api/types'

/** The backend's limit per offer. */
export const MAX_QUANTITY = 10

const KEY = 'abene.guest-cart'

/** Product, seller and price are only a preview until fresh ones are loaded. */
export interface GuestItem {
  offer_id: string
  quantity: number
  unit_price_cents: number
  product: ItemProduct
  seller: { id: string; name: string }
}

function isGuestItem(value: unknown): value is GuestItem {
  const item = value as GuestItem | null
  return (
    typeof item?.offer_id === 'string' &&
    Number.isInteger(item.quantity) &&
    item.quantity > 0 &&
    Number.isInteger(item.unit_price_cents) &&
    typeof item.product?.slug === 'string' &&
    typeof item.product.title === 'string' &&
    typeof item.seller?.name === 'string'
  )
}

/** Anyone can edit localStorage, so broken items are dropped. */
export function parseGuestCart(raw: string | null): GuestItem[] {
  try {
    const items: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(items) ? items.filter(isGuestItem) : []
  } catch {
    return []
  }
}

export function withQuantity(items: GuestItem[], item: GuestItem, quantity: number): GuestItem[] {
  if (quantity < 1) return items.filter((other) => other.offer_id !== item.offer_id)
  const updated = { ...item, quantity: Math.min(quantity, MAX_QUANTITY) }
  return items.some((other) => other.offer_id === item.offer_id)
    ? items.map((other) => (other.offer_id === item.offer_id ? updated : other))
    : [...items, updated]
}

const listeners = new Set<() => void>()
const notifyAll = () => listeners.forEach((notify) => notify())

export function readGuestCart(): GuestItem[] {
  return parseGuestCart(localStorage.getItem(KEY))
}

export function setGuestItem(item: GuestItem, quantity: number) {
  localStorage.setItem(KEY, JSON.stringify(withQuantity(readGuestCart(), item, quantity)))
  notifyAll()
}

export function clearGuestCart() {
  localStorage.removeItem(KEY)
  notifyAll()
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  window.addEventListener('storage', notify) // changes made in other tabs
  return () => {
    listeners.delete(notify)
    window.removeEventListener('storage', notify)
  }
}

// useSyncExternalStore needs the same array while the stored text is the same.
let cachedRaw: string | null = null
let cachedItems: GuestItem[] = []

function snapshot(): GuestItem[] {
  const raw = localStorage.getItem(KEY)
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedItems = parseGuestCart(raw)
  }
  return cachedItems
}

export function useGuestCart(): GuestItem[] {
  return useSyncExternalStore(subscribe, snapshot)
}
