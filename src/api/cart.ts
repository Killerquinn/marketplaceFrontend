import { useIsMutating, useMutation, useQueries, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { MAX_QUANTITY, clearGuestCart, readGuestCart, setGuestItem, useGuestCart, type GuestItem } from '../lib/guestCart'
import { showToast } from '../lib/toast'
import { api, isStatus } from './client'
import { productQuery, serverCartQuery } from './queries'
import type { AdjustedItem, Cart, CartItem, MergedCart, Offer, ProductPage } from './types'

/** One cart for the whole UI, whether it lives on the server or in localStorage. */
export function useCart() {
  const server = useQuery(serverCartQuery)
  const guestItems = useGuestCart()
  const isGuest = server.data === null

  const slugs = isGuest ? [...new Set(guestItems.map((item) => item.product.slug))] : []
  const products = useQueries({ queries: slugs.map((slug) => productQuery(slug)) })

  const cart = isGuest
    ? buildGuestCart(
        guestItems,
        new Map(
          slugs.map((slug, i) => {
            const query = products[i]
            return [slug, isStatus(query?.error, 404) ? null : query?.data]
          }),
        ),
      )
    : (server.data ?? undefined)

  return {
    cart,
    count: cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0,
    error: server.error,
    retry: server.refetch,
  }
}

/** Uses fresh prices and stock. A product is undefined while it loads and null if it no longer exists. */
export function buildGuestCart(guest: GuestItem[], products: Map<string, ProductPage | null | undefined>): Cart {
  const items = guest.map((item): CartItem => {
    const product = products.get(item.product.slug)
    const offer = product?.offers.find((other) => other.offer_id === item.offer_id)
    const price = offer?.price_cents ?? item.unit_price_cents
    const available = product === undefined ? item.quantity : (offer?.available_count ?? 0)
    return {
      ...item,
      unit_price_cents: price,
      line_total_cents: price * item.quantity,
      available_count: available,
      unavailable: available < item.quantity,
    }
  })
  return {
    items,
    total_cents: items.reduce((sum, item) => sum + (item.unavailable ? 0 : item.line_total_cents), 0),
    currency: 'EUR',
  }
}

export function toGuestItem(product: ProductPage, offer: Offer): GuestItem {
  return {
    offer_id: offer.offer_id,
    quantity: 1,
    unit_price_cents: offer.price_cents,
    product: {
      slug: product.slug,
      title: product.title,
      cover_url: product.cover_url,
      platform: product.platform,
      region: product.region.name,
    },
    seller: { id: offer.seller.id, name: offer.seller.name },
  }
}

export function useSetQuantity() {
  const client = useQueryClient()
  return useMutation({
    mutationKey: ['set-quantity'],
    mutationFn: ({ item, quantity }: { item: GuestItem; quantity: number }) => saveQuantity(client, item, quantity),
    onError: () => client.invalidateQueries({ queryKey: serverCartQuery.queryKey }),
  })
}

async function saveQuantity(client: QueryClient, item: GuestItem, quantity: number) {
  const server = await client.ensureQueryData(serverCartQuery)
  if (server === null) {
    setGuestItem(item, quantity)
    return
  }
  const path = `/cart/items/${item.offer_id}`
  const cart = quantity > 0 ? await api<Cart>(path, 'PUT', { quantity }) : await api<Cart>(path, 'DELETE')
  client.setQueryData(serverCartQuery.queryKey, cart)
}

/** Catalog cards have no offer id, so the product is loaded first. Its first offer is the cheapest. */
export function useAddCheapestOffer(slug: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const product = await client.fetchQuery(productQuery(slug))
      const offer = product.offers[0]
      if (!offer) throw new Error(`${product.title} is out of stock`)

      const items = (await client.ensureQueryData(serverCartQuery))?.items ?? readGuestCart()
      const inCart = items.find((item) => item.offer_id === offer.offer_id)?.quantity ?? 0
      if (roomLeft(offer.available_count, inCart) === 0) {
        throw new Error('You already have every key of the cheapest offer in your cart')
      }
      await saveQuantity(client, toGuestItem(product, offer), inCart + 1)
      return product.title
    },
    onSuccess: (title) => showToast(`${title} is in your cart`),
    onError: () => client.invalidateQueries({ queryKey: serverCartQuery.queryKey }),
  })
}

/** How many more keys of an offer fit in the cart. */
export function roomLeft(available: number, inCart: number): number {
  return Math.max(0, Math.min(available, MAX_QUANTITY) - inCart)
}

export function useAddItemsToCart() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (items: { offer_id: string; quantity: number; product: { title: string } }[]) => {
      const merged = await mergeCart(items)
      client.setQueryData(serverCartQuery.queryKey, toCart(merged))
      reportAdjusted(merged.adjusted, items)
    },
  })
}

function mergeCart(items: { offer_id: string; quantity: number }[]): Promise<MergedCart> {
  return api<MergedCart>('/cart/merge', 'POST', {
    items: items.map(({ offer_id, quantity }) => ({ offer_id, quantity })),
  })
}

function toCart({ items, total_cents, currency }: MergedCart): Cart {
  return { items, total_cents, currency }
}

function reportAdjusted(adjusted: AdjustedItem[], items: { offer_id: string; product: { title: string } }[]) {
  for (const { offer_id, quantity } of adjusted) {
    const title = items.find((item) => item.offer_id === offer_id)?.product.title ?? 'An item'
    showToast(quantity === 0 ? `${title} is no longer available` : `${title}: quantity changed to ${quantity}`)
  }
}

const mergeKey = ['merge-guest-cart']

/** Moves the guest cart to the server once after login. Mounted once, at the root. */
export function useMergeGuestCart() {
  const client = useQueryClient()
  const { data: server } = useQuery(serverCartQuery)
  const hasGuestItems = useGuestCart().length > 0

  const { mutate } = useMutation({
    mutationKey: mergeKey,
    mutationFn: () =>
      // Every open tab notices the login. The lock lets only the first one merge, or the quantities would double.
      navigator.locks.request('abene.merge-cart', async () => {
        const items = readGuestCart()
        if (items.length === 0) return client.invalidateQueries({ queryKey: serverCartQuery.queryKey })
        const merged = await mergeCart(items)
        clearGuestCart()
        client.setQueryData(serverCartQuery.queryKey, toCart(merged))
        reportAdjusted(merged.adjusted, items)
      }),
  })

  const isLoggedIn = Boolean(server)
  useEffect(() => {
    if (isLoggedIn && hasGuestItems) mutate()
  }, [isLoggedIn, hasGuestItems, mutate])
}

export function useIsMerging(): boolean {
  return useIsMutating({ mutationKey: mergeKey }) > 0
}
