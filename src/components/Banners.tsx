import { useState, type FocusEvent, type MouseEvent, type PointerEvent } from 'react'
import { Link } from 'react-router'
import type { Banner } from '../api/types'

/** One banner is open and the others are folded: next to each other on wide screens, stacked on narrow ones. */
export function Banners({ banners }: { banners: Banner[] }) {
  const [chosen, setChosen] = useState<string>()
  const openID = banners.some((banner) => banner.id === chosen) ? chosen : banners[0]?.id

  return (
    <section aria-label="Promotions" className="mx-auto flex h-96 max-w-7xl flex-col lg:h-80 lg:flex-row">
      {banners.map((banner) => (
        <BannerLink key={banner.id} banner={banner} isOpen={banner.id === openID} onOpen={() => setChosen(banner.id)} />
      ))}
    </section>
  )
}

const slide = 'duration-400 ease-out motion-reduce:transition-none'

function BannerLink({ banner, isOpen, onOpen }: { banner: Banner; isOpen: boolean; onOpen: () => void }) {
  const link = {
    className: `relative block min-h-0 min-w-0 basis-0 overflow-hidden bg-deep transition-[flex-grow] ${slide} ${
      isOpen ? 'grow-4 lg:grow-7' : 'grow'
    }`,
    // A tap also sends pointer and focus events. They are skipped, so that the tap itself can open the banner.
    onPointerEnter: (event: PointerEvent) => event.pointerType === 'mouse' && onOpen(),
    onFocus: (event: FocusEvent) => event.currentTarget.matches(':focus-visible') && onOpen(),
    onClick: (event: MouseEvent) => {
      // A mouse or the keyboard has already opened it, even if this render doesn't know yet.
      if (isOpen || (event.nativeEvent as globalThis.PointerEvent).pointerType !== 'touch') return
      event.preventDefault()
      onOpen()
    },
    children: (
      <>
        <img src={banner.image_url} alt="" className="absolute inset-0 size-full object-cover object-[65%]" />
        <span className="absolute inset-0 flex items-end bg-linear-to-t from-deep/90 via-deep/10">
          <span
            className={`w-full leading-tight font-extrabold transition-[font-size,padding] ${slide} ${
              isOpen ? 'p-4 text-3xl lg:p-6 lg:text-5xl' : 'px-4 py-3 text-base lg:p-3 lg:text-xs xl:p-4 xl:text-sm'
            }`}
          >
            {banner.title}
          </span>
        </span>
      </>
    ),
  }
  // The API may also send a link to another site.
  return banner.link_url.startsWith('/') ? (
    <Link to={banner.link_url} {...link} />
  ) : (
    <a href={banner.link_url} target="_blank" rel="noopener noreferrer" {...link} />
  )
}
