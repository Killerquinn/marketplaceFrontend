import { useCart } from '../api/cart'
import { CartLine } from '../components/CartLine'
import { Button, ButtonLink, ErrorMessage, Loading, Message } from '../components/ui'
import { CheckoutLayout } from '../layouts/CheckoutLayout'
import { money } from '../lib/format'

export function CartPage() {
  const { cart, count, error, retry } = useCart()
  const hasUnavailable = cart?.items.some((item) => item.unavailable)

  return (
    <CheckoutLayout step={1}>
      <title>Cart - Abene</title>
      {!cart ? (
        error ? <ErrorMessage error={error} onRetry={() => void retry()} /> : <Loading />
      ) : cart.items.length === 0 ? (
        <Message title="Your cart is empty" text="Find something to play and it will show up here.">
          <ButtonLink to="/store">Go to the store</ButtonLink>
        </Message>
      ) : (
        <div className="grid gap-5 md:grid-cols-[1fr_20rem] md:items-start">
          <section className="bg-panel p-4">
            <h1 className="mb-4 text-lg">My cart</h1>
            <ul className="flex flex-col gap-3">
              {cart.items.map((item) => (
                <CartLine key={item.offer_id} item={item} />
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-4 bg-panel p-5" aria-label="Summary">
            <h2 className="text-lg">Summary</h2>
            <div className="flex justify-between">
              <span>Products</span>
              <b>{count}</b>
            </div>
            <div className="flex items-baseline justify-between border-t border-white/15 pt-4 font-bold">
              <span>Total</span>
              <span className="text-2xl" data-testid="cart-total">
                {money(cart.total_cents)}
              </span>
            </div>
            {hasUnavailable ? (
              <>
                <Button disabled>Proceed to checkout</Button>
                <p className="text-xs font-semibold text-danger">Some items aren't available. They are not in the total, change or remove them to continue.</p>
              </>
            ) : (
              <ButtonLink to="/checkout">Proceed to checkout</ButtonLink>
            )}
            <ButtonLink to="/store" look="outline">
              Continue shopping
            </ButtonLink>
          </section>
        </div>
      )}
    </CheckoutLayout>
  )
}
