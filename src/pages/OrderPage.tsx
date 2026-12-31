import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CircleCheck, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useAddItemsToCart } from '../api/cart'
import { api, isStatus } from '../api/client'
import { orderQuery } from '../api/queries'
import type { Order } from '../api/types'
import { ItemRow } from '../components/ItemRow'
import { KeyBox } from '../components/KeyBox'
import { StatusBadge, orderName } from '../components/OrderStatus'
import { Button, ButtonLink, ErrorMessage, Loading } from '../components/ui'
import { CheckoutLayout } from '../layouts/CheckoutLayout'
import { FullLayout } from '../layouts/FullLayout'
import { countdown, dateTime, money } from '../lib/format'
import { showError, showToast } from '../lib/toast'
import { NotFoundPage } from './NotFoundPage'

export function OrderPage() {
  const { id = '' } = useParams()
  const { data: order, error, refetch } = useQuery({
    ...orderQuery(id),
    // The server decides when the order expires, so ask it again once the time is up.
    refetchInterval: ({ state }) => {
      if (state.data?.status !== 'pending') return false
      return Math.max(1000, Math.min(Date.parse(state.data.expires_at) - Date.now() + 500, 2 ** 31 - 1))
    },
  })

  if (isStatus(error, 404)) return <NotFoundPage />
  if (!order) {
    return <FullLayout>{error ? <ErrorMessage error={error} onRetry={() => void refetch()} /> : <Loading />}</FullLayout>
  }
  if (order.status === 'pending') {
    return (
      <CheckoutLayout step={2}>
        <PendingOrder order={order} />
      </CheckoutLayout>
    )
  }
  return (
    <FullLayout>
      <div className="mx-auto max-w-3xl px-4 py-8">
        <ClosedOrder order={order} />
      </div>
    </FullLayout>
  )
}

function PendingOrder({ order }: { order: Order }) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const addItems = useAddItemsToCart()

  const pay = useMutation({
    mutationFn: () => api<Order>(`/orders/${order.id}/pay`, 'POST'),
    meta: { silent: true },
    onSuccess: (paid) => {
      client.setQueryData(orderQuery(order.id).queryKey, paid)
      void client.invalidateQueries({ queryKey: ['orders', 'list'] })
      // The bought keys are gone from the stock.
      void client.invalidateQueries({ queryKey: ['product'] })
      window.scrollTo(0, 0)
    },
    onError: async (error) => {
      if (isStatus(error, 402)) {
        showToast('Payment declined', 'error')
        // The backend emptied the cart when the order was placed.
        await addItems.mutateAsync(order.items).catch(() => {})
        await navigate('/cart')
      } else if (!isStatus(error, 401)) {
        showError(error)
      }
      void client.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  return (
    <div className="grid gap-5 md:grid-cols-[1fr_20rem] md:items-start">
      <title>Payment - Abene</title>
      <section className="bg-panel p-5">
        <h1 className="mb-5 text-lg">Order {orderName(order.id)}</h1>
        <Items order={order} />
      </section>
      <section className="flex flex-col gap-4 bg-panel p-5" aria-label="Payment">
        <Timer expiresAt={order.expires_at} />
        <div className="flex items-baseline justify-between border-t border-white/15 pt-4 font-bold">
          <span>Total</span>
          <span className="text-2xl">{money(order.total_cents, order.currency)}</span>
        </div>
        <Button busy={pay.isPending} onClick={() => pay.mutate()}>
          Pay {money(order.total_cents, order.currency)}
        </Button>
        <p className="text-center text-xs text-muted">This is a test payment. No real money is charged.</p>
      </section>
    </div>
  )
}

function Timer({ expiresAt }: { expiresAt: string }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])
  const left = Date.parse(expiresAt) - now

  return (
    <div className="flex items-center gap-3">
      <Clock className={left < 60_000 ? 'text-danger' : 'text-step'} aria-hidden />
      <div>
        <div className="text-xs text-muted">Your keys are reserved for</div>
        <div role="timer" className={`text-xl font-bold tabular-nums ${left < 60_000 ? 'text-danger' : ''}`}>
          {countdown(left)}
        </div>
      </div>
    </div>
  )
}

function ClosedOrder({ order }: { order: Order }) {
  const navigate = useNavigate()
  const addItems = useAddItemsToCart()

  return (
    <>
      <title>{`Order ${orderName(order.id)} - Abene`}</title>
      {order.status === 'paid' && (
        <div className="mb-6 flex items-center gap-4 bg-section p-5">
          <CircleCheck size={32} className="shrink-0 text-step" aria-hidden />
          <div>
            <h2 className="text-lg">Your keys are ready</h2>
            <p className="text-muted">You can always find them again in My orders.</p>
          </div>
        </div>
      )}
      <section className="bg-panel p-5">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg">Order {orderName(order.id)}</h1>
            <span className="text-xs text-muted">{dateTime(order.created_at)}</span>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <Items order={order} />
        <div className="mt-6 flex items-baseline justify-between border-t border-white/15 pt-4 font-bold">
          <span>Total</span>
          <span className="text-2xl">{money(order.total_cents, order.currency)}</span>
        </div>
      </section>

      {order.status !== 'paid' && (
        <div className="mt-6 flex flex-col items-center gap-4 text-center">
          <p className="text-muted">
            {order.status === 'failed'
              ? "This order wasn't paid in time, so its keys are no longer reserved."
              : 'The payment was declined, so the order was cancelled.'}
          </p>
          <Button
            busy={addItems.isPending}
            onClick={() => addItems.mutate(order.items, { onSuccess: () => navigate('/cart') })}
          >
            Add items back to cart
          </Button>
        </div>
      )}
      <div className="mt-6 text-center">
        <ButtonLink to="/orders" look="outline">
          All my orders
        </ButtonLink>
      </div>
    </>
  )
}

function Items({ order }: { order: Order }) {
  return (
    <ul className="flex flex-col gap-5">
      {order.items.map((item) => (
        <ItemRow key={item.offer_id} item={item}>
          {item.keys && (
            <div className="mt-3 flex flex-col gap-2">
              {item.keys.map((code) => (
                <KeyBox key={code} code={code} />
              ))}
            </div>
          )}
        </ItemRow>
      ))}
    </ul>
  )
}
