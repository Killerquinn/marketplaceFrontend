import type { OrderStatus } from '../api/types'

const looks: Record<OrderStatus, [name: string, style: string]> = {
  pending: ['Waiting for payment', 'bg-accent text-deep'],
  paid: ['Paid', 'bg-step text-white'],
  failed: ['Expired', 'bg-white/20'],
  cancelled: ['Cancelled', 'bg-white/20'],
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const [name, style] = looks[status]
  return <span className={`rounded-xs px-2 py-1 text-xs font-bold whitespace-nowrap ${style}`}>{name}</span>
}

/** Orders have no number, so the start of the id stands in for one. */
export function orderName(id: string): string {
  return `#${id.slice(0, 8).toUpperCase()}`
}
