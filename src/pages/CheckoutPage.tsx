import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { useCart, useIsMerging } from '../api/cart'
import { ApiError, api, isStatus } from '../api/client'
import { orderQuery, serverCartQuery } from '../api/queries'
import { useIsLoggedIn } from '../api/session'
import type { Order, UnavailableItem } from '../api/types'
import { AuthPanel } from '../components/AuthPanel'
import { ItemRow } from '../components/ItemRow'
import { Button, ButtonLink, ErrorMessage, Loading, Message } from '../components/ui'
import { CheckoutLayout } from '../layouts/CheckoutLayout'
import { money } from '../lib/format'
import { showError } from '../lib/toast'

export function CheckoutPage() {
  const { cart, error, retry } = useCart()
  const isLoggedIn = useIsLoggedIn()
  const isMerging = useIsMerging()
  const navigate = useNavigate()
  const client = useQueryClient()

  const placeOrder = useMutation({
    mutationFn: () => api<Order>('/orders', 'POST'),
    meta: { silent: true },
    onSuccess: async (order) => {
      client.setQueryData(orderQuery(order.id).queryKey, order)
      void client.invalidateQueries({ queryKey: ['orders', 'list'] })
      await navigate(`/orders/${order.id}`, { replace: true })
      void client.invalidateQueries({ queryKey: serverCartQuery.queryKey })
    },
    onError: (failure) => {
      void client.invalidateQueries({ queryKey: serverCartQuery.queryKey })
      if (!isStatus(failure, 409) && !isStatus(failure, 401)) showError(failure)
    },
  })

  if (!cart) {
    return <CheckoutLayout step={2}>{error ? <ErrorMessage error={error} onRetry={() => void retry()} /> : <Loading />}</CheckoutLayout>
  }
  // While merging, the server cart may still be empty.
  if (cart.items.length === 0 && !placeOrder.isPending) {
    return (
      <CheckoutLayout step={2}>
        {isMerging ? (
          <Loading />
        ) : (
          <Message title="Your cart is empty" text="There is nothing to pay for yet.">
            <ButtonLink to="/store">Go to the store</ButtonLink>
          </Message>
        )}
      </CheckoutLayout>
    )
  }

  const hasUnavailable = cart.items.some((item) => item.unavailable)
  return (
    <CheckoutLayout step={2}>
      <title>Checkout - Abene</title>
      <h1 className="sr-only">Checkout</h1>
      <div className="grid gap-5 md:grid-cols-[1fr_22rem] md:items-start">
        <section className="bg-panel p-6">
          {isLoggedIn ? (
            <div className="flex gap-4">
              <CircleCheck className="shrink-0 text-step" aria-hidden />
              <div className="leading-relaxed">
                <h2 className="text-lg">You are logged in</h2>
                <p className="text-muted">
                  Placing the order reserves your keys for 15 minutes. You pay on the next page and get the keys right away.
                </p>
              </div>
            </div>
          ) : (
            <>
              <h2 className="mb-1 text-lg">Where should we deliver your keys?</h2>
              <p className="mb-6 text-muted">Log in or create an account. Your cart stays as it is.</p>
              <AuthPanel />
            </>
          )}
        </section>

        <section className="flex flex-col gap-5 bg-panel p-5" aria-label="Summary">
          <ul className="flex flex-col gap-4">
            {cart.items.map((item) => (
              <ItemRow key={item.offer_id} item={item}>
                {item.unavailable && <p className="text-xs font-bold text-danger">Not available in this quantity</p>}
              </ItemRow>
            ))}
          </ul>
          <div className="flex items-baseline justify-between border-t border-white/15 pt-4 font-bold">
            <span>Total</span>
            <span className="text-2xl">{money(cart.total_cents)}</span>
          </div>
          {placeOrder.error && <OrderProblem error={placeOrder.error} />}
          {hasUnavailable && !placeOrder.error && (
            <p className="font-semibold text-danger">
              Some items aren't available. <CartLink />
            </p>
          )}
          <Button busy={placeOrder.isPending} disabled={!isLoggedIn || isMerging || hasUnavailable} onClick={() => placeOrder.mutate()}>
            Place order
          </Button>
          {!isLoggedIn && <p className="text-center text-xs text-muted">Log in first to place the order</p>}
        </section>
      </div>
    </CheckoutLayout>
  )
}

function CartLink() {
  return (
    <Link to="/cart" className="text-accent underline">
      Update your cart
    </Link>
  )
}

function OrderProblem({ error }: { error: Error }) {
  if (!(error instanceof ApiError) || error.status !== 409) return null
  const { order_id: orderID, items } = error.body as { order_id?: string; items?: UnavailableItem[] }

  return (
    <div role="alert" className="flex flex-col gap-2 border border-danger bg-danger/10 p-4 leading-relaxed">
      {orderID ? (
        <>
          <b>You have an unpaid order</b>
          <span>Pay for it, or wait until its reservation ends, before placing a new one.</span>
          <Link to={`/orders/${orderID}`} className="font-bold text-accent underline">
            Go to the unpaid order
          </Link>
        </>
      ) : (
        <>
          <b>Some items are out of stock</b>
          <ul className="list-disc pl-5">
            {items?.map((item) => (
              <li key={item.offer_id}>
                {item.title}: {item.available_count === 0 ? 'out of stock' : `you want ${item.requested}, only ${item.available_count} left`}
              </li>
            ))}
          </ul>
          <CartLink />
        </>
      )}
    </div>
  )
}
