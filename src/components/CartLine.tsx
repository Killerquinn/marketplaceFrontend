import { Trash2, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { useSetQuantity } from '../api/cart'
import type { CartItem } from '../api/types'
import { MAX_QUANTITY } from '../lib/guestCart'
import { money } from '../lib/format'
import { Cover } from './Cover'
import { QuantityStepper } from './QuantityStepper'

export function CartLine({ item, small = false, onNavigate }: { item: CartItem; small?: boolean; onNavigate?: () => void }) {
  const setQuantity = useSetQuantity()
  const { product, seller } = item
  const canKeep = Math.min(item.available_count, MAX_QUANTITY)

  return (
    <li
      data-testid="cart-line"
      className={`flex gap-3 rounded-xs p-3 ${item.unavailable ? 'bg-danger/10 ring-1 ring-danger' : small ? '' : 'bg-nav'}`}
    >
      <Link to={`/product/${product.slug}`} onClick={onNavigate} tabIndex={-1} aria-hidden className="shrink-0">
        <Cover url={product.cover_url} className={`${small ? 'h-16 w-12' : 'h-28 w-20'} ${item.unavailable ? 'opacity-50' : ''}`} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs text-muted">
            Sold by <b className="text-white">{seller.name}</b>
          </span>
          <button
            type="button"
            aria-label={`Remove ${product.title}`}
            className="text-muted hover:text-white disabled:opacity-40"
            disabled={setQuantity.isPending}
            onClick={() => setQuantity.mutate({ item, quantity: 0 })}
          >
            <Trash2 size={16} />
          </button>
        </div>
        <Link to={`/product/${product.slug}`} onClick={onNavigate} className="line-clamp-2 font-bold hover:underline">
          {product.title}
        </Link>
        <span className="text-xs text-muted">
          {product.platform} · {product.region}
        </span>
        <div className="mt-auto flex items-center justify-between">
          <QuantityStepper item={item} />
          <span className={`font-bold ${item.unavailable ? 'text-muted line-through' : ''}`}>{money(item.line_total_cents)}</span>
        </div>
        {item.unavailable && (
          <p className="flex flex-wrap items-center gap-2 text-xs font-bold text-danger">
            <TriangleAlert size={14} aria-hidden />
            {canKeep === 0 ? 'Out of stock, remove it to continue' : `Only ${item.available_count} left`}
            {canKeep > 0 && (
              <button
                type="button"
                className="text-accent underline"
                disabled={setQuantity.isPending}
                onClick={() => setQuantity.mutate({ item, quantity: canKeep })}
              >
                Change to {canKeep}
              </button>
            )}
          </p>
        )}
      </div>
    </li>
  )
}
