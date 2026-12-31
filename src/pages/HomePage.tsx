import { useQuery } from '@tanstack/react-query'
import { homepageQuery } from '../api/queries'
import { Banners } from '../components/Banners'
import { ProductGrid } from '../components/ProductCard'
import { ButtonLink, ErrorMessage, Loading, Message } from '../components/ui'
import { FullLayout } from '../layouts/FullLayout'

/** Shows whatever blocks the API sends, in its order. A block that failed there is simply not in the list. */
export function HomePage() {
  const { data, error, refetch } = useQuery(homepageQuery)

  return (
    <FullLayout>
      <title>Abene - digital keys for games and more</title>
      {!data ? (
        error ? <ErrorMessage error={error} onRetry={() => void refetch()} /> : <Loading />
      ) : data.blocks.length === 0 ? (
        <Message title="Welcome to Abene" text="There is nothing to highlight right now, but the store is open.">
          <ButtonLink to="/store">Go to the store</ButtonLink>
        </Message>
      ) : (
        <div className="[&>section[data-products]:nth-of-type(odd)]:bg-section">
          <h1 className="sr-only">Abene</h1>
          {data.blocks.map((block) =>
            block.type === 'banners' ? (
              <Banners key={block.type} banners={block.items} />
            ) : (
              <section key={block.type} data-products aria-label={block.title} className="py-10">
                <div className="mx-auto max-w-6xl px-4">
                  <h2 className="mb-5 text-2xl">{block.title}</h2>
                  <ProductGrid products={block.items} />
                </div>
              </section>
            ),
          )}
        </div>
      )}
    </FullLayout>
  )
}
