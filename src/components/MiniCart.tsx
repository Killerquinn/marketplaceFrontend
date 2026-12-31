import { ShoppingCart, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useCart } from '../api/cart'
import { money } from '../lib/format'
import { CartLine } from './CartLine'
import { ButtonLink } from './ui'

export function MiniCart() {
  const { cart, count } = useCart()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    box.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <div className="sm:relative">
      <button
        type="button"
        className="relative p-2"
        aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ShoppingCart size={24} />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e02846] px-1 text-xs font-bold">
            {count}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30 bg-deep/60" onClick={close} aria-hidden />
          <div
            ref={box}
            role="dialog"
            aria-label="My shopping cart"
            tabIndex={-1}
            className="absolute inset-x-3 top-full z-40 bg-raised shadow-2xl outline-none sm:inset-x-auto sm:right-0 sm:w-96"
          >
            <div className="flex items-center justify-between border-b border-white/15 px-4 py-3">
              <h2 className="text-base">My shopping cart</h2>
              <button type="button" aria-label="Close cart" onClick={close}>
                <X size={20} />
              </button>
            </div>
            {!cart || cart.items.length === 0 ? (
              <p className="px-4 py-10 text-center text-muted">{cart ? 'Your cart is empty' : 'Loading your cart'}</p>
            ) : (
              <>
                <ul className="flex max-h-[50vh] flex-col gap-2 overflow-y-auto p-2">
                  {cart.items.map((item) => (
                    <CartLine key={item.offer_id} item={item} small onNavigate={close} />
                  ))}
                </ul>
                <div className="flex flex-col gap-3 border-t border-white/15 p-4">
                  <div className="flex items-baseline justify-between font-bold">
                    <span>Total</span>
                    <span className="text-2xl">{money(cart.total_cents)}</span>
                  </div>
                  <ButtonLink to="/cart" onClick={close}>
                    View cart
                  </ButtonLink>
                  <ButtonLink to="/checkout" look="outline" onClick={close}>
                    Checkout now
                  </ButtonLink>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  )
}
