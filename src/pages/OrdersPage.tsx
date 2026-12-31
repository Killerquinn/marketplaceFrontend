import { useInfiniteQuery } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { ordersQuery } from '../api/queries'
import type { Order } from '../api/types'
import { Cover } from '../components/Cover'
import { StatusBadge, orderName } from '../components/OrderStatus'
import { Button, ButtonLink, ErrorMessage, Loading, Message } from '../components/ui'
import { FullLayout } from '../layouts/FullLayout'
import { dateTime, money } from '../lib/format'

export function OrdersPage() {
  const { data, error, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useInfiniteQuery(ordersQuery)
  const orders = data?.pages.flatMap((page) => page.orders ?? [])

  return (
    <FullLayout>
      <title>My orders - Abene</title>
      {!orders ? (
        error ? <ErrorMessage error={error} onRetry={() => void refetch()} /> : <Loading />
      ) : orders.length === 0 ? (
        <Message title="No orders yet" text="Everything you buy will be listed here, together with its keys.">
          <ButtonLink to="/store">Go to the store</ButtonLink>
        </Message>
      ) : (
        <div className="mx-auto max-w-3xl px-4 py-8">
          <h1 className="mb-5 text-2xl">My orders</h1>
          <ul className="flex flex-col gap-3">
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} />
            ))}
          </ul>
          {hasNextPage && (
            <div className="mt-8 text-center">
              <Button look="outline" busy={isFetchingNextPage} onClick={() => void fetchNextPage()}>
                Load more
              </Button>
            </div>
          )}
        </div>
      )}
    </FullLayout>
  )
}

function OrderRow({ order }: { order: Order }) {
  const [first, ...others] = order.items
  return (
    <li>
      <Link to={`/orders/${order.id}`} data-testid="order-row" className="flex items-center gap-4 bg-panel p-4 hover:bg-section">
        <Cover url={first?.product.cover_url ?? null} className="h-20 w-15 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">
            {first?.product.title}
            {others.length > 0 && ` and ${others.length} more`}
          </div>
          <div className="mt-1 text-xs text-muted">
            {orderName(order.id)} · {dateTime(order.created_at)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <StatusBadge status={order.status} />
            <b>{money(order.total_cents, order.currency)}</b>
          </div>
        </div>
        <ChevronRight className="shrink-0 text-muted" aria-hidden />
      </Link>
    </li>
  )
}
