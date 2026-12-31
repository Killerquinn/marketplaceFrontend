import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { Banner } from '../api/types'

export function Banners({ banners }: { banners: Banner[] }) {
  const large = banners.filter((banner) => banner.size === 'large')
  const small = banners.filter((banner) => banner.size === 'small')

  return (
    <section aria-label="Promotions" className="mx-auto flex max-w-7xl flex-col md:h-80 md:flex-row">
      {large.map((banner) => (
        <BannerLink key={banner.id} banner={banner} className="h-52 md:h-full md:flex-7">
          <span className="text-3xl md:text-5xl">{banner.title}</span>
        </BannerLink>
      ))}
      {small.length > 0 && (
        <div className="flex h-40 md:h-full md:flex-3">
          {small.map((banner) => (
            <BannerLink key={banner.id} banner={banner} className="h-full flex-1">
              <span className="text-sm md:text-base">{banner.title}</span>
            </BannerLink>
          ))}
        </div>
      )}
    </section>
  )
}

function BannerLink({ banner, className, children }: { banner: Banner; className: string; children: ReactNode }) {
  const style = `group relative block min-w-0 overflow-hidden bg-deep ${className}`
  const content = (
    <>
      <img
        src={banner.image_url}
        alt=""
        className="absolute inset-0 size-full object-cover object-[65%] transition-transform duration-500 group-hover:scale-105"
      />
      <span className="absolute inset-0 flex items-end bg-linear-to-t from-deep/90 via-deep/10 p-4 leading-tight font-extrabold md:p-6">
        {children}
      </span>
    </>
  )
  // The API may also send a link to another site.
  return banner.link_url.startsWith('/') ? (
    <Link to={banner.link_url} className={style}>
      {content}
    </Link>
  ) : (
    <a href={banner.link_url} className={style}>
      {content}
    </a>
  )
}
