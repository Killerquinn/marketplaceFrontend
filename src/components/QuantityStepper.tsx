import { Minus, Plus } from 'lucide-react'
import { roomLeft, useSetQuantity } from '../api/cart'
import type { CartItem } from '../api/types'

export function QuantityStepper({ item }: { item: CartItem }) {
  const setQuantity = useSetQuantity()
  const change = (quantity: number) => setQuantity.mutate({ item, quantity })
  const button = 'rounded-xs p-1.5 hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className={button}
        aria-label={`One less ${item.product.title}`}
        disabled={setQuantity.isPending || item.quantity <= 1}
        onClick={() => change(item.quantity - 1)}
      >
        <Minus size={14} />
      </button>
      <span className="min-w-6 text-center font-bold" aria-label="Quantity">
        {item.quantity}
      </span>
      <button
        type="button"
        className={button}
        aria-label={`One more ${item.product.title}`}
        disabled={setQuantity.isPending || roomLeft(item.available_count, item.quantity) === 0}
        onClick={() => change(item.quantity + 1)}
      >
        <Plus size={14} />
      </button>
    </div>
  )
}
