import { useRef, useState, type ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { discountPercent, isSizeAvailable, money, shopifyImg, type Product } from './collection'
import type { Store } from './main'

const paths = {
  upRight: 'M5 19 19 5M7 5h12v12',
  right: 'M3 12h18m-7-7 7 7-7 7',
  left: 'M21 12H3m7 7-7-7 7-7',
  up: 'M12 21V3m-7 7 7-7 7 7',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  close: 'M5 5l14 14M19 5 5 19',
  search: 'M17 17l5 5M18.5 10.5a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  menu: 'M3 8h18M3 16h18',
  down: 'm6 9 6 6 6-6',
  heart: 'M12 20.4s-7-4.5-9.2-8.7C1.2 8.7 3 5.2 6.5 5c2-.1 3.6 1 5.5 3.1C13.9 6 15.5 4.9 17.5 5c3.5.2 5.3 3.7 3.7 6.7C19 15.9 12 20.4 12 20.4Z',
  check: 'm5 12 5 5 9-10',
}

export function Icon({
  name,
  stroke = 1.5,
  filled = false,
}: {
  name: keyof typeof paths
  stroke?: number
  filled?: boolean
}) {
  return (
    <svg
      className="icon"
      aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={stroke}
      viewBox="0 0 24 24"
    >
      <path d={paths[name]} />
    </svg>
  )
}

export function Photo({
  src,
  alt,
  sizes,
  eager = false,
  className,
}: {
  src: string
  alt: string
  sizes?: string
  eager?: boolean
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  if (!src || failed)
    return (
      <span className="photo-error" role="img" aria-label={alt}>
        Photograph unavailable
      </span>
    )
  const src640 = shopifyImg(src, 640)
  const src1100 = shopifyImg(src, 1100)
  const src1600 = shopifyImg(src, 1600)
  return (
    <img
      className={className}
      aria-busy={loading}
      onLoad={() => setLoading(false)}
      onError={() => setFailed(true)}
      src={src1100}
      srcSet={`${src640} 640w, ${src1100} 1100w, ${src1600} 1600w`}
      sizes={sizes || '(max-width: 740px) 100vw, 50vw'}
      width={1024}
      height={1536}
      alt={alt}
      referrerPolicy="no-referrer"
      draggable="false"
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
    />
  )
}

export function Wordmark({ className = 'wordmark' }: { className?: string }) {
  return <img className={className} src="/heggee-wordmark.png" alt="HEGGEE" width="1021" height="250" />
}

export function BrandMark({ width = 44, height = 34 }: { width?: number; height?: number }) {
  return <img className="brand-mark" src="/heggee-mark.png" alt="" width={width} height={height} />
}

export function Flat({
  p,
  index = 0,
  lazy = false,
  width = 800,
}: {
  p: Product
  index?: number
  lazy?: boolean
  width?: number
}) {
  const [failed, setFailed] = useState(false)
  const url = p.images[index] || p.images[0] || ''
  if (!url || failed)
    return (
      <span className="photo-error" role="img" aria-label={p.name}>
        {p.name}
      </span>
    )
  return (
    <img
      className="flat"
      loading={lazy ? 'lazy' : 'eager'}
      onError={() => setFailed(true)}
      src={shopifyImg(url, width)}
      width="1024"
      height="1536"
      alt={`${p.name} — ${p.color}`}
      referrerPolicy="no-referrer"
      draggable="false"
    />
  )
}

export function Price({ p }: { p: Product }) {
  const off = discountPercent(p)
  return (
    <span className="price-stack">
      <span>{money(p.price)}</span>
      {p.compareAt && p.compareAt > p.price && (
        <>
          <s className="compare-price">{money(p.compareAt)}</s>
          {off > 0 && <span className="off-label">−{off}%</span>}
        </>
      )}
    </span>
  )
}

export function Grid({ items }: { items: Product[] }) {
  const store = useOutletContext<Store | undefined>()
  return (
    <div className={items.length === 3 ? 'grid trio' : 'grid'}>
      {items.map((p) => {
        const hasSecond = p.images.length > 1
        const allSoldOut = p.variants.every((v) => !v.available)
        const limitedSizes = !allSoldOut && p.variants.some((v) => !v.available)
        const saved = store ? store.wishlist.includes(p.id) : false
        return (
          <article key={p.id} className="card">
            <div className="card-media">
              <Link to={'/product/' + p.id} className="swapper" aria-label={p.name}>
                <Flat p={p} index={0} lazy width={720} />
                {hasSecond && <Flat p={p} index={1} lazy width={720} />}
              </Link>
              {store && (
                <button
                  type="button"
                  className={saved ? 'wish-btn is-saved' : 'wish-btn'}
                  aria-pressed={saved}
                  aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
                  onClick={() => store.toggleWish(p.id)}
                >
                  <Icon name="heart" filled={saved} />
                </button>
              )}
              {store && !allSoldOut && (
                <div className="quick-add" role="group" aria-label={`Quick add ${p.name}`}>
                  <span className="quick-add-label">Quick add</span>
                  <div className="quick-add-sizes">
                    {p.sizes.slice(0, 6).map((s) => {
                      const avail = isSizeAvailable(p, s, p.color)
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={!avail}
                          aria-label={avail ? `Add ${p.name} size ${s} to bag` : `Size ${s} sold out`}
                          onClick={() => store.add(p, s, p.color)}
                        >
                          {s}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
            <Link to={'/product/' + p.id} className="card-caption">
              <span className="card-name">{p.name}</span>
              <Price p={p} />
              <span className="card-meta">
                <span>
                  {p.color} · {p.category}
                </span>
                {allSoldOut && <span className="card-status">Sold out</span>}
                {limitedSizes && <span className="card-status">Limited sizes</span>}
              </span>
            </Link>
          </article>
        )
      })}
    </div>
  )
}

export function Heading({
  title,
  to,
  children,
}: {
  title: string
  to: string
  children: ReactNode
}) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      <Link className="arrow" to={to}>
        {children}
        <Icon name="upRight" />
      </Link>
    </div>
  )
}

export function Gallery({
  slides,
  thumbs,
  label,
}: {
  slides: ReactNode[]
  thumbs?: { src: string; alt: string }[]
  label: string
}) {
  const [index, set] = useState(0)
  const origin = useRef(0)
  const move = (n: number) => set((i) => (i + n + slides.length) % slides.length)
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <section
      className="gallery"
      aria-label={label}
      aria-roledescription="carousel"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') move(-1)
        if (e.key === 'ArrowRight') move(1)
      }}
      onTouchStart={(e) => (origin.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const delta = e.changedTouches[0].clientX - origin.current
        if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1)
      }}
    >
      <div className="stage" aria-live="polite">
        <div className="slide" key={index}>
          {slides[index]}
        </div>
        {slides.length > 1 && (
          <div className="gallery-nav">
            <button aria-label="Previous image" onClick={() => move(-1)}>
              <Icon name="left" />
            </button>
            <span>
              {pad(index + 1)} / {pad(slides.length)}
            </span>
            <button aria-label="Next image" onClick={() => move(1)}>
              <Icon name="right" />
            </button>
          </div>
        )}
      </div>
      {thumbs && thumbs.length > 1 && (
        <div className="gallery-thumbs" role="group" aria-label="Product image thumbnails">
          {thumbs.map((t, i) => (
            <button
              key={t.src}
              type="button"
              className="thumb-btn"
              aria-current={i === index ? 'true' : undefined}
              aria-label={`View image ${i + 1}`}
              onClick={() => set(i)}
            >
              <img
                src={shopifyImg(t.src, 220)}
                alt={t.alt}
                loading="lazy"
                referrerPolicy="no-referrer"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
