import { Link } from 'react-router'
import { useAddCheapestOffer } from '../api/cart'
import type { CatalogProduct } from '../api/types'
import { money } from '../lib/format'
import { Cover } from './Cover'
import { Button, ButtonLink } from './ui'

/** On hover the text slides up over the cover and two buttons follow it. Touch screens have no hover: a tap opens the product. */
export function ProductCard({ product }: { product: CatalogProduct }) {
  const path = `/product/${product.slug}`
  const addToCart = useAddCheapestOffer(product.slug)

  return (
    // clip instead of hidden: focusing a button below the edge must not scroll the card.
    <article
      data-testid="product-card"
      className="group flex h-full flex-col overflow-clip rounded-xs border border-step/70 bg-deep transition-colors hover:border-accent"
    >
      <Link to={path} tabIndex={-1} aria-hidden className="relative block overflow-hidden">
        <Cover url={product.cover_url} className="aspect-3/4 w-full transition-transform duration-300 group-hover:scale-105" />
        <span className="absolute inset-x-0 bottom-0 bg-deep/80 py-1.5 text-center text-xs font-semibold">{product.platform}</span>
      </Link>
      <div className="relative flex flex-1 flex-col bg-deep transition-transform duration-300 ease-out group-hover:-translate-y-24 group-has-[:focus-visible]:-translate-y-24 motion-reduce:transition-none">
        <Link to={path} className="flex flex-1 flex-col p-3">
          <h3 className="line-clamp-2 leading-snug">{product.title}</h3>
          <span className="mt-1.5 mb-3 text-xs font-semibold text-region uppercase">{product.region}</span>
          <span className="mt-auto text-xs text-muted">
            From{' '}
            {product.list_price_cents !== null && (
              <>
                <s>{money(product.list_price_cents, product.currency)}</s>{' '}
                <b className="text-discount">-{product.discount_percent}%</b>
              </>
            )}
          </span>
          <span className="text-xl font-bold">{money(product.price_cents, product.currency)}</span>
        </Link>
        <div className="absolute inset-x-0 top-full flex h-24 flex-col gap-2 bg-deep px-3 pb-3">
          <Button
            className="flex-1 !px-2 !py-0"
            busy={addToCart.isPending}
            aria-label={`Add ${product.title} to cart`}
            onClick={() => addToCart.mutate()}
          >
            Add to cart
          </Button>
          <ButtonLink to={`${path}#offers`} look="outline" className="flex-1 !px-2 !py-0">
            Offers
          </ButtonLink>
        </div>
      </div>
    </article>
  )
}

export function ProductGrid({ products, className = '' }: { products: CatalogProduct[]; className?: string }) {
  return (
    <ul className={`grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 ${className}`}>
      {products.map((product) => (
        <li key={product.slug}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  )
}
