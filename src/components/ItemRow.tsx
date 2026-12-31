import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { CartItem, OrderItem } from '../api/types'
import { money } from '../lib/format'
import { Cover } from './Cover'

/** A read-only item, for checkout and orders. */
export function ItemRow({ item, children }: { item: CartItem | OrderItem; children?: ReactNode }) {
  const { product } = item
  return (
    <li className="flex gap-3">
      <Cover url={product.cover_url} className="h-20 w-15 shrink-0" />
      <div className="min-w-0 flex-1">
        <span className="text-xs text-muted">
          Sold by <b className="text-white">{item.seller.name}</b>
        </span>
        <div className="flex items-start justify-between gap-3 font-bold">
          <Link to={`/product/${product.slug}`} className="hover:underline">
            {product.title}
          </Link>
          <span>{money(item.line_total_cents)}</span>
        </div>
        <span className="text-xs text-muted">
          {product.platform} · {product.region} · {item.quantity} × {money(item.unit_price_cents)}
        </span>
        {children}
      </div>
    </li>
  )
}
