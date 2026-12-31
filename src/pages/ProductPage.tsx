import { useQuery } from '@tanstack/react-query'
import { Globe, KeyRound, Monitor, ShoppingCart, Star, Tag, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { roomLeft, toGuestItem, useCart, useSetQuantity } from '../api/cart'
import { isStatus } from '../api/client'
import { filtersQuery, productQuery } from '../api/queries'
import type { Offer, ProductPage as Product } from '../api/types'
import { Cover } from '../components/Cover'
import { Button, ButtonLink, ErrorMessage, Loading } from '../components/ui'
import { FullLayout } from '../layouts/FullLayout'
import { money } from '../lib/format'
import { showToast } from '../lib/toast'
import { NotFoundPage } from './NotFoundPage'

export function ProductPage() {
  const { slug = '' } = useParams()
  const { data: product, error, refetch } = useQuery(productQuery(slug))

  if (isStatus(error, 404)) return <NotFoundPage />
  return (
    <FullLayout>
      {product ? <Details product={product} /> : error ? <ErrorMessage error={error} onRetry={() => void refetch()} /> : <Loading />}
    </FullLayout>
  )
}

function Details({ product }: { product: Product }) {
  const { data: filters } = useQuery(filtersQuery)
  const typeName = filters?.types.find((type) => type.value === product.type)?.name ?? product.type
  const { hash } = useLocation()
  useEffect(() => {
    // The browser can't do this itself: the offers appear only after loading.
    if (hash === '#offers') document.getElementById('offers')?.scrollIntoView()
  }, [hash])
  const best = product.offers[0] // the API sorts them: cheapest first, then by rating

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <title>{`${product.title} - Abene`}</title>
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap gap-2 text-xs text-muted">
        <Link to="/store" className="hover:text-white">
          Store
        </Link>
        <span aria-hidden>›</span>
        <Link to={`/store?type=${product.type}`} className="hover:text-white">
          {typeName}
        </Link>
        <span aria-hidden>›</span>
        <span>{product.title}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[1fr_18rem] lg:items-start">
        <section className="flex flex-col gap-6 sm:flex-row">
          <Cover url={product.cover_url} className="aspect-3/4 w-40 shrink-0 self-center border border-step/70 sm:w-52 sm:self-start" />
          <div className="flex-1">
            <h1 className="text-2xl leading-tight sm:text-3xl">{product.title}</h1>
            <dl className="mt-6 grid grid-cols-2 gap-5 border-b border-white/15 pb-6">
              <Fact icon={Globe} name="Region" value={product.region.name} />
              <Fact icon={Monitor} name="Platform" value={product.platform} />
              <Fact icon={Tag} name="Type" value={typeName} />
              <Fact icon={KeyRound} name="Delivery" value="Digital key" />
            </dl>
            <p className="mt-6 leading-relaxed text-muted">{product.description}</p>
          </div>
        </section>

        <aside className="bg-raised p-5 lg:row-span-2">
          {best ? (
            <>
              <span className="text-xs font-bold text-accent uppercase">Best offer</span>
              <OfferPrice offer={best} large />
              <p className="mt-1 mb-4 text-xs text-muted">
                Sold by <b className="text-white">{best.seller.name}</b>
              </p>
              <AddToCart product={product} offer={best} className="w-full" />
            </>
          ) : (
            <>
              <p className="text-xl font-bold">Out of stock</p>
              <p className="mt-2 mb-4 text-muted">No seller has a key for this product right now.</p>
              <ButtonLink to="/store" look="outline" className="w-full">
                Browse the store
              </ButtonLink>
            </>
          )}
        </aside>

        {best && (
          <section aria-labelledby="offers">
            <h2 id="offers" className="mb-3 scroll-mt-4 text-lg">
              <span className="text-region">{product.offers.length}</span> {product.offers.length === 1 ? 'offer' : 'offers'}
            </h2>
            <ul className="flex flex-col gap-2">
              {product.offers.map((offer) => (
                <OfferRow key={offer.offer_id} product={product} offer={offer} isBest={offer === best} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

function Fact({ icon: Icon, name, value }: { icon: LucideIcon; name: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <Icon size={26} className="shrink-0 text-step" aria-hidden />
      <div>
        <dt className="text-xs text-muted">{name}</dt>
        <dd className="font-bold">{value}</dd>
      </div>
    </div>
  )
}

function OfferPrice({ offer, large = false }: { offer: Offer; large?: boolean }) {
  return (
    <div>
      <div className={`font-bold ${large ? 'mt-1 text-3xl' : 'text-lg'}`}>{money(offer.price_cents, offer.currency)}</div>
      {offer.list_price_cents !== null && (
        <div className="text-xs text-muted">
          <s>{money(offer.list_price_cents, offer.currency)}</s> <b className="text-discount">-{offer.discount_percent}%</b>
        </div>
      )}
    </div>
  )
}

function OfferRow({ product, offer, isBest }: { product: Product; offer: Offer; isBest: boolean }) {
  const { seller } = offer
  return (
    <li
      data-testid="offer"
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 bg-section p-4 ${isBest ? 'ring-2 ring-accent' : ''}`}
    >
      {seller.avatar ? (
        <img src={seller.avatar} alt="" className="size-10 rounded-full object-cover" />
      ) : (
        <span className="flex size-10 items-center justify-center rounded-full bg-raised font-bold" aria-hidden>
          {seller.name.charAt(0)}
        </span>
      )}
      <div className="min-w-32 flex-1">
        <div className="flex flex-wrap items-center gap-2 font-bold">
          {seller.name}
          {isBest && <span className="rounded-xs bg-accent px-1.5 py-0.5 text-[11px] text-deep">Best offer</span>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
          <span className="flex items-center gap-1">
            <Star size={12} className="fill-accent text-accent" aria-hidden />
            {seller.rating === null ? 'No rating yet' : `${seller.rating.toFixed(2)} rating`}
          </span>
          <span>{offer.available_count} available</span>
        </div>
      </div>
      <div className="text-right">
        <OfferPrice offer={offer} />
      </div>
      <AddToCart product={product} offer={offer} outline={!isBest} className="max-sm:w-full" />
    </li>
  )
}

function AddToCart({ product, offer, outline = false, className }: { product: Product; offer: Offer; outline?: boolean; className: string }) {
  const { cart } = useCart()
  const setQuantity = useSetQuantity()
  const inCart = cart?.items.find((item) => item.offer_id === offer.offer_id)?.quantity ?? 0
  const isFull = roomLeft(offer.available_count, inCart) === 0

  return (
    <Button
      look={outline ? 'outline' : 'primary'}
      className={className}
      busy={setQuantity.isPending}
      disabled={!cart || isFull}
      onClick={() =>
        setQuantity.mutate(
          { item: toGuestItem(product, offer), quantity: inCart + 1 },
          { onSuccess: () => showToast(`${product.title} is in your cart`) },
        )
      }
    >
      <ShoppingCart size={16} aria-hidden />
      {isFull ? 'All in your cart' : 'Add to cart'}
    </Button>
  )
}
