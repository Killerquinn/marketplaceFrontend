// These types mirror the dto packages of the Go backend. Prices are in cents.

export interface Option {
  value: string
  name: string
}

export interface CatalogProduct {
  slug: string
  title: string
  cover_url: string | null
  type: string
  platform: string
  region: string
  price_cents: number
  list_price_cents: number | null
  discount_percent: number | null
  currency: string
}

export interface CatalogPage {
  products: CatalogProduct[] | null
  next_cursor: string | null
  total?: number
}

export interface CatalogFilters {
  types: Option[]
  platforms: Option[]
  regions: Option[]
  min_price_cents: number
  max_price_cents: number
}

export interface Offer {
  offer_id: string
  seller: { id: string; name: string; rating: number | null; avatar: string | null }
  price_cents: number
  list_price_cents: number | null
  discount_percent: number | null
  currency: string
  available_count: number
}

export interface ProductPage {
  id: string
  slug: string
  title: string
  description: string
  type: string
  cover_url: string | null
  platform: string
  region: { code: string; name: string }
  min_price_cents: number | null
  currency: string | null
  offers: Offer[]
}

export interface ItemProduct {
  slug: string
  title: string
  cover_url: string | null
  platform: string
  region: string
}

export interface CartItem {
  offer_id: string
  quantity: number
  unit_price_cents: number
  line_total_cents: number
  available_count: number
  unavailable: boolean
  product: ItemProduct
  seller: { id: string; name: string }
}

export interface Cart {
  items: CartItem[]
  total_cents: number
  currency: string
}

export interface AdjustedItem {
  offer_id: string
  requested: number
  quantity: number
}

export interface MergedCart extends Cart {
  adjusted: AdjustedItem[]
}

export type OrderStatus = 'pending' | 'paid' | 'failed' | 'cancelled'

export interface OrderItem {
  offer_id: string
  quantity: number
  unit_price_cents: number
  line_total_cents: number
  product: ItemProduct
  seller: { id: string; name: string }
  keys?: string[]
}

export interface Order {
  id: string
  status: OrderStatus
  total_cents: number
  currency: string
  created_at: string
  expires_at: string
  items: OrderItem[]
}

export interface OrdersPage {
  orders: Order[] | null
  next_cursor: string | null
}

export interface UnavailableItem {
  offer_id: string
  title: string
  requested: number
  available_count: number
}

export interface Banner {
  id: string
  title: string
  image_url: string
  link_url: string
  size: 'large' | 'small'
}

export type HomeBlock =
  | { type: 'banners'; items: Banner[] }
  | { type: 'best_sellers' | 'deals' | 'lowest_prices' | 'new'; title: string; items: CatalogProduct[] }

export interface Homepage {
  blocks: HomeBlock[]
}
