import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildGuestCart, roomLeft } from '../api/cart'
import type { ProductPage } from '../api/types'
import { countdown, parseEuros } from './format'
import { parseGuestCart, withQuantity, type GuestItem } from './guestCart'
import { safeNext } from './next'

const item: GuestItem = {
  offer_id: 'o1',
  quantity: 2,
  unit_price_cents: 500,
  product: { slug: 'hades', title: 'Hades', cover_url: null, platform: 'Steam', region: 'Global' },
  seller: { id: 's1', name: 'Seller' },
}

function product(price: number, available: number): ProductPage {
  const offer = { offer_id: 'o1', price_cents: price, available_count: available } as ProductPage['offers'][number]
  return { slug: 'hades', offers: [offer] } as ProductPage
}

describe('guest cart', () => {
  it('drops anything broken', () => {
    expect(parseGuestCart(null)).toEqual([])
    expect(parseGuestCart('{oops')).toEqual([])
    expect(parseGuestCart('{"a":1}')).toEqual([])
    expect(parseGuestCart(JSON.stringify([item, null, { ...item, quantity: 0 }, { offer_id: 'x' }]))).toEqual([item])
  })

  it('adds, changes, caps and removes', () => {
    expect(withQuantity([], item, 1)).toEqual([{ ...item, quantity: 1 }])
    expect(withQuantity([item], item, 99)).toEqual([{ ...item, quantity: 10 }])
    expect(withQuantity([item], item, 0)).toEqual([])
  })

  it('uses fresh prices and leaves unavailable items out of the total', () => {
    expect(buildGuestCart([item], new Map([['hades', undefined]]))).toMatchObject({ total_cents: 1000 })
    expect(buildGuestCart([item], new Map([['hades', product(700, 5)]]))).toMatchObject({ total_cents: 1400 })
    for (const gone of [product(700, 1), { ...product(700, 1), offers: [] }, null]) {
      const cart = buildGuestCart([item], new Map([['hades', gone]]))
      expect(cart.total_cents).toBe(0)
      expect(cart.items[0]?.unavailable).toBe(true)
    }
  })

  it('knows how much still fits', () => {
    expect(roomLeft(3, 1)).toBe(2)
    expect(roomLeft(50, 10)).toBe(0)
    expect(roomLeft(1, 4)).toBe(0)
  })
})

describe('format', () => {
  it('parses prices', () => {
    expect(['12,50', '12.5', ' 7 ', '0.29'].map(parseEuros)).toEqual([1250, 1250, 700, 29])
    expect(['', '-1', 'abc', '1.234', '1e3'].map(parseEuros)).toEqual([null, null, null, null, null])
  })

  it('counts down', () => {
    expect([899_100, 61_000, 0, -5000].map(countdown)).toEqual(['15:00', '1:01', '0:00', '0:00'])
  })
})

describe('safeNext', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('stays on this site', () => {
    vi.stubGlobal('location', { origin: 'https://abene.test' })
    expect(safeNext('/orders/1?a=b')).toBe('/orders/1?a=b')
    for (const bad of [null, '', 'https://evil.test', '//evil.test', '/\\evil.test', '/\t/evil.test', 'javascript:alert(1)']) {
      expect(safeNext(bad)).toBe('/')
    }
  })
})
