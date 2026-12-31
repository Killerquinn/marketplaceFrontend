import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { api, isStatus } from './client'
import type { Cart, CatalogFilters, CatalogPage, Homepage, Order, OrdersPage, ProductPage } from './types'

/** The cart of the logged-in user, or null for a guest. No endpoint returns the user, so this also tells who is logged in. */
export const serverCartQuery = queryOptions({
  queryKey: ['server-cart'],
  queryFn: async (): Promise<Cart | null> => {
    try {
      return await api<Cart>('/cart')
    } catch (error) {
      if (isStatus(error, 401)) return null
      throw error
    }
  },
})

export const homepageQuery = queryOptions({
  queryKey: ['homepage'],
  queryFn: () => api<Homepage>('/homepage'),
})

export const filtersQuery = queryOptions({
  queryKey: ['catalog-filters'],
  queryFn: () => api<CatalogFilters>('/catalog/filters'),
  staleTime: 10 * 60 * 1000,
})

export const catalogQuery = (params: string) =>
  infiniteQueryOptions({
    queryKey: ['catalog', params],
    queryFn: ({ pageParam }) => {
      const query = new URLSearchParams(params)
      if (pageParam) query.set('cursor', pageParam)
      return api<CatalogPage>(`/catalog?${query}`)
    },
    initialPageParam: '',
    getNextPageParam: (page) => page.next_cursor,
  })

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ['product', slug],
    queryFn: () => api<ProductPage>(`/products/${encodeURIComponent(slug)}`),
  })

export const ordersQuery = infiniteQueryOptions({
  queryKey: ['orders', 'list'],
  queryFn: ({ pageParam }) => api<OrdersPage>(`/orders${pageParam && `?cursor=${encodeURIComponent(pageParam)}`}`),
  initialPageParam: '',
  getNextPageParam: (page) => page.next_cursor,
})

export const orderQuery = (id: string) =>
  queryOptions({
    queryKey: ['orders', 'one', id],
    queryFn: () => api<Order>(`/orders/${encodeURIComponent(id)}`),
  })
