import { Link } from 'react-router'
import type { CatalogProduct } from '../api/types'
import { money } from '../lib/format'
import { Cover } from './Cover'

export function ProductCard({ product }: { product: CatalogProduct }) {
  return (
    <Link
      to={`/product/${product.slug}`}
      data-testid="product-card"
      className="group flex h-full flex-col rounded-xs border border-step/70 bg-deep transition-colors hover:border-accent"
    >
      <div className="relative overflow-hidden">
        <Cover url={product.cover_url} className="aspect-3/4 w-full transition-transform duration-300 group-hover:scale-105" />
        <span className="absolute inset-x-0 bottom-0 bg-deep/80 py-1.5 text-center text-xs font-semibold">{product.platform}</span>
      </div>
      <div className="flex flex-1 flex-col p-3">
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
      </div>
    </Link>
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
