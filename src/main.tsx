import {
  lazy,
  StrictMode,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createRoot } from 'react-dom/client'
import {
  createBrowserRouter,
  Link,
  Outlet,
  RouterProvider,
  ScrollRestoration,
  useLocation,
} from 'react-router-dom'
import { Home } from './editorial'
import {
  calculatePricing,
  categories,
  categoryPath,
  DEFAULT_OG_IMAGE,
  findVariant,
  FREE_SHIPPING_THRESHOLD,
  getCollectionMeta,
  money,
  pieces,
  POLO_BUNDLE_PAIR_PRICE,
  product,
  searchPieces,
  shopifyImg,
  STORE_INFO,
  type Product,
} from './collection'
import { BrandMark, Flat, Icon, Wordmark } from './ui'
import './styles.css'
import './editorial.css'
import { useStorefrontMotion, useDrawerMotion } from './motion'

const Lookbook = lazy(() => import('./editorial').then((m) => ({ default: m.Lookbook })))
const About = lazy(() => import('./about').then((m) => ({ default: m.About })))
const Shop = lazy(() => import('./store').then((m) => ({ default: m.Shop })))
const ProductPage = lazy(() => import('./store').then((m) => ({ default: m.ProductPage })))
const Checkout = lazy(() => import('./store').then((m) => ({ default: m.Checkout })))
const Missing = lazy(() => import('./store').then((m) => ({ default: m.Missing })))

type Panel =
  | 'Search'
  | 'Bag'
  | 'Saved'
  | 'Menu'
  | 'Shop'
  | 'Size guide'
  | 'Shipping & returns'
  | 'Privacy'
type Item = { id: string; variantId: number; size: string; color: string; qty: number }
type Line = Item & { p: Product }
type Pricing = ReturnType<typeof calculatePricing>

export type Store = {
  open: (name: Panel) => void
  add: (p: Product, size: string, color?: string, variantId?: number) => void
  lines: Line[]
  pricing: Pricing
  wishlist: string[]
  toggleWish: (id: string) => void
  recentIds: string[]
  recordView: (id: string) => void
}

const bagKeyV2 = 'heggee.bag.v2'
const bagKeyV1 = 'heggee.bag.v1'
const wishKey = 'heggee.wishlist.v1'
const recentKey = 'heggee.recent.v1'
const announceKey = 'heggee.announce.dismissed.v1'

function getIdList(key: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(raw)
      ? raw.filter((id): id is string => typeof id === 'string' && Boolean(product(id)))
      : []
  } catch {
    return []
  }
}

function normSize(s: string) {
  const u = s.trim().toUpperCase()
  if (u === 'XXL') return '2XL'
  if (u === 'XXXL') return '3XL'
  return s.trim()
}

function getBag(): Item[] {
  try {
    const rawText = localStorage.getItem(bagKeyV2) || localStorage.getItem(bagKeyV1) || '[]'
    const raw = JSON.parse(rawText) as Partial<Item>[]
    const result: Item[] = []
    for (const i of raw) {
      if (!i.id || !i.size || !Number.isSafeInteger(i.qty) || (i.qty ?? 0) <= 0) continue
      const p = product(i.id)
      if (!p) continue
      const size = normSize(i.size)
      if (!p.sizes.includes(size)) continue
      const color = i.color || p.color
      const variant = findVariant(p, size, color)
      result.push({
        id: p.id,
        variantId: i.variantId || variant?.variantId || p.shopifyId,
        size,
        color,
        qty: i.qty!,
      })
    }
    return result
  } catch {
    return []
  }
}

function setMeta(selector: string, attr: string, value: string) {
  const el = document.querySelector(selector)
  if (!el) return
  el.setAttribute(attr, value)
}

function updateJsonLd(payload: Record<string, unknown>) {
  let el = document.getElementById('heggee-ld')
  if (!el) {
    el = document.createElement('script')
    el.id = 'heggee-ld'
    el.setAttribute('type', 'application/ld+json')
    document.head.append(el)
  }
  el.textContent = JSON.stringify(payload)
}

function App() {
  const [panel, open] = useState<Panel | null>(null)
  const [bag, setBag] = useState(getBag)
  const [wishlist, setWishlist] = useState<string[]>(() => getIdList(wishKey))
  const [recentIds, setRecentIds] = useState<string[]>(() => getIdList(recentKey))
  const [showAnnounce, setShowAnnounce] = useState(() => {
    try {
      return sessionStorage.getItem(announceKey) !== '1'
    } catch {
      return true
    }
  })
  const [storageError, setError] = useState(false)
  const lines: Line[] = bag
    .map((i) => {
      const p = product(i.id)
      return p ? { ...i, p } : null
    })
    .filter((l): l is Line => l !== null)
  const pricing = calculatePricing(lines)
  const count = lines.reduce((n, i) => n + i.qty, 0)
  const freeProgress = Math.min(1, pricing.discountedSubtotal / FREE_SHIPPING_THRESHOLD)
  const location = useLocation()
  useStorefrontMotion(location.pathname)
  const main = useRef<HTMLElement>(null)
  const key = useRef(location.key)

  useLayoutEffect(() => {
    const path = location.pathname
    const seg = path.split('/').at(-1)
    const item = path.startsWith('/product/') ? product(seg) : undefined
    const colMeta = path.startsWith('/shop/') ? getCollectionMeta(seg) : undefined
    const label =
      item?.name ||
      colMeta?.label ||
      (
        {
          '/': 'Men’s & Women’s',
          '/shop': 'Shop All 66 Styles',
          '/about': 'About',
          '/lookbook': 'Lookbook ’26',
          '/checkout': 'Order Summary',
        } as Record<string, string>
      )[path] ||
      'Page unavailable'

    const title = path === '/' ? 'HEGGEE — Men’s & Women’s Ready-to-Wear Store' : `${label} — HEGGEE`
    const description =
      item?.description ||
      colMeta?.description ||
      'Shop HEGGEE ready-to-wear for men and women: co-ord sets at ₹1,999, crisp shirts, waffle knits, cargo joggers & satin nightwear. Free shipping above ₹1,999.'
    const ogImage = item?.images[0] ? shopifyImg(item.images[0], 1200) : DEFAULT_OG_IMAGE
    const ogAlt = item ? `${item.name} — ${item.color}` : 'HEGGEE Black Minimal Co-Ord Set'
    const canonicalUrl = `${STORE_INFO.site}${path}`
    const ogUrl = `${window.location.origin}${path}`

    document.title = title
    setMeta('meta[name="description"]', 'content', description)
    setMeta('meta[property="og:type"]', 'content', item ? 'product' : 'website')
    setMeta('meta[property="og:url"]', 'content', ogUrl)
    setMeta('meta[property="og:title"]', 'content', title)
    setMeta('meta[property="og:description"]', 'content', description)
    setMeta('meta[property="og:image"]', 'content', ogImage)
    setMeta('meta[property="og:image:alt"]', 'content', ogAlt)
    setMeta('meta[name="twitter:title"]', 'content', title)
    setMeta('meta[name="twitter:description"]', 'content', description)
    setMeta('meta[name="twitter:image"]', 'content', ogImage)
    setMeta('meta[name="twitter:image:alt"]', 'content', ogAlt)
    setMeta('link[rel="canonical"]', 'href', canonicalUrl)

    if (item) {
      const anyAvailable = item.variants.some((v) => v.available)
      updateJsonLd({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: item.name,
        description: item.description,
        image: item.images.map((u) => shopifyImg(u, 1200)),
        sku: String(item.shopifyId),
        brand: { '@type': 'Brand', name: 'HEGGEE' },
        category: item.category,
        offers: {
          '@type': 'Offer',
          url: canonicalUrl,
          priceCurrency: 'INR',
          price: item.price,
          availability: anyAvailable
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        },
      })
    } else {
      updateJsonLd({
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Organization',
            name: 'HEGGEE',
            url: STORE_INFO.site,
            logo: `${STORE_INFO.site}/heggee-wordmark.png`,
            email: STORE_INFO.email,
            telephone: '+917719660650',
            contactPoint: {
              '@type': 'ContactPoint',
              telephone: '+917719660650',
              contactType: 'customer support',
              areaServed: 'IN',
              availableLanguage: ['en', 'hi'],
            },
            description:
              'Everyday essentials, co-ord sets, crisp shirts, waffle knits, cargo joggers, and satin & chiffon nightwear for men and women.',
          },
          {
            '@type': 'WebSite',
            name: 'HEGGEE',
            url: STORE_INFO.site,
          },
        ],
      })
    }

    if (key.current !== location.key) {
      open(null)
      main.current?.focus({ preventScroll: true })
      key.current = location.key
    }
  }, [location])

  useEffect(() => {
    try {
      localStorage.setItem(bagKeyV2, JSON.stringify(bag))
    } catch {
      setError(true)
    }
  }, [bag])

  useEffect(() => {
    try {
      localStorage.setItem(wishKey, JSON.stringify(wishlist))
    } catch {
      // ignore storage errors
    }
  }, [wishlist])

  useEffect(() => {
    try {
      localStorage.setItem(recentKey, JSON.stringify(recentIds))
    } catch {
      // ignore storage errors
    }
  }, [recentIds])

  const toggleWish = useCallback((id: string) => {
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]))
  }, [])

  const recordView = useCallback((id: string) => {
    setRecentIds((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 8))
  }, [])

  function dismissAnnounce() {
    setShowAnnounce(false)
    try {
      sessionStorage.setItem(announceKey, '1')
    } catch {
      // ignore storage errors
    }
  }

  function add(p: Product, size: string, color?: string, variantId?: number) {
    const chosenColor = color || p.color
    const resolvedVariant = findVariant(p, size, chosenColor)
    const finalVariantId = variantId || resolvedVariant?.variantId || p.shopifyId
    const index = bag.findIndex(
      (i) => i.id === p.id && i.size === size && i.color === chosenColor,
    )
    if (index < 0)
      setBag([...bag, { id: p.id, variantId: finalVariantId, size, color: chosenColor, qty: 1 }])
    else change(index, bag[index].qty + 1)
    open('Bag')
  }

  function change(index: number, qty: number) {
    setBag(bag.map((item, i) => (i === index ? { ...item, qty } : item)).filter((i) => i.qty > 0))
  }

  return (
    <>
      <a className="skip" href="#main">
        Jump to main content
      </a>
      {showAnnounce && (
        <div className="announce-bar" role="region" aria-label="Store promotion">
          <span>
            Free shipping above {money(FREE_SHIPPING_THRESHOLD)} ·{' '}
            <Link to="/shop/polos">Any 2 Signature Polos for {money(POLO_BUNDLE_PAIR_PRICE)}</Link>
          </span>
          <button
            type="button"
            className="announce-close"
            aria-label="Dismiss announcement"
            onClick={dismissAnnounce}
          >
            <Icon name="close" />
          </button>
        </div>
      )}
      <header>
        <Link to="/" className="brand-link" aria-label="HEGGEE home">
          <Wordmark className="wordmark-nav" />
        </Link>

        <nav aria-label="Primary">
          <button type="button" aria-expanded={panel === 'Shop'} onClick={() => open('Shop')}>
            Shop <Icon name="plus" />
          </button>
          <Link to="/shop/co-ords">Co-Ords</Link>
          <Link to="/shop/night-suits">Night Suits</Link>
          <Link to="/lookbook">Lookbook</Link>
          <Link to="/about">About</Link>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => open('Menu')}
            aria-label="Open menu"
          >
            <Icon name="menu" />
            <span>Menu</span>
          </button>
          <button type="button" className="search" onClick={() => open('Search')} aria-label="Search">
            <Icon name="search" />
            <span>Search</span>
          </button>
          <button
            type="button"
            className="wish-nav"
            onClick={() => open('Saved')}
            aria-label={`Saved items (${wishlist.length})`}
          >
            <Icon name="heart" filled={wishlist.length > 0} />
            {wishlist.length > 0 && <span>{wishlist.length}</span>}
          </button>
          <button type="button" className="bag" onClick={() => open('Bag')}>
            Bag ({count})
          </button>
        </div>
      </header>

      <main id="main" tabIndex={-1} ref={main}>
        <div key={location.pathname} className="page">
          <Suspense fallback={<div className="route-loading">Loading…</div>}>
            <Outlet
              context={
                { open, add, lines, pricing, wishlist, toggleWish, recentIds, recordView } satisfies Store
              }
            />
          </Suspense>
        </div>
      </main>

      <footer>
        <div className="foot-top">
          <div className="foot-brand">
            <Link to="/" aria-label="HEGGEE home">
              <BrandMark width={44} height={34} />
            </Link>
            <p>
              Everyday essentials for men and women. Co-ord sets, crisp shirts, waffle knits, cargo
              joggers, and satin &amp; chiffon nightwear.
            </p>
          </div>
          <div className="foot-links">
            <strong>Collections</strong>
            {categories.slice(0, 4).map((c) => (
              <Link key={c} to={categoryPath(c)}>
                {c}
              </Link>
            ))}
          </div>
          <div className="foot-links">
            <strong>Wardrobe</strong>
            {categories.slice(4).map((c) => (
              <Link key={c} to={categoryPath(c)}>
                {c}
              </Link>
            ))}
            <Link to="/lookbook">Lookbook</Link>
          </div>
          <div className="foot-links">
            <strong>Client Care</strong>
            <Link to="/about">About HEGGEE</Link>
            <button type="button" onClick={() => open('Size guide')}>
              Size guide
            </button>
            <button type="button" onClick={() => open('Shipping & returns')}>
              Shipping &amp; returns
            </button>
            <button type="button" onClick={() => open('Privacy')}>
              Privacy
            </button>
            <a href={STORE_INFO.whatsappHref} target="_blank" rel="noopener noreferrer">
              WhatsApp support
            </a>
          </div>
          <button
            type="button"
            className="arrow top-arrow"
            onClick={() => {
              window.scrollTo({
                top: 0,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
            }}
          >
            Top <Icon name="up" />
          </button>
        </div>
        <div className="foot-wordmark">
          <Link to="/" aria-label="HEGGEE home">
            <Wordmark />
          </Link>
        </div>
        <div className="row foot-bottom">
          <span>
            {STORE_INFO.brand} · {STORE_INFO.email} · {STORE_INFO.phone}
          </span>
          <span>India (INR ₹) · Free shipping above {money(FREE_SHIPPING_THRESHOLD)}</span>
        </div>
      </footer>

      {panel && (
        <Drawer
          key={panel}
          title={panel}
          placement={panel === 'Shop' ? 'top' : 'right'}
          close={() => open(null)}
        >
          {panel === 'Search' ? (
            <Search />
          ) : panel === 'Saved' ? (
            <SavedPanel wishlist={wishlist} toggleWish={toggleWish} />
          ) : panel === 'Bag' ? (
            <>
              {storageError && (
                <p role="alert">Browser storage is blocked. Your bag will clear on page reload.</p>
              )}
              {lines.length === 0 ? (
                <div className="bag-empty">
                  <p>Your bag is currently empty.</p>
                  <Link to="/shop" className="solid">
                    <span>Browse all {pieces.length} styles</span>
                    <Icon name="right" />
                  </Link>
                </div>
              ) : (
                <>
                  <div className="shipping-bar">
                    <span className="muted">
                      {pricing.remainingForFreeShipping === 0
                        ? 'Complimentary shipping unlocked across India.'
                        : `Add ${money(pricing.remainingForFreeShipping)} more for complimentary shipping.`}
                    </span>
                    <div className="progress-track" aria-hidden="true">
                      <div
                        className="progress-fill"
                        style={{ transform: `scaleX(${freeProgress})` }}
                      />
                    </div>
                  </div>
                  {pricing.poloCount === 1 && (
                    <p className="bundle-callout" style={{ marginTop: '10px', marginBottom: '4px' }}>
                      Add 1 more Signature Polo to unlock <strong>2 for {money(POLO_BUNDLE_PAIR_PRICE)}</strong>.
                    </p>
                  )}
                  <div className="bag-lines">
                    {lines.map(({ p, qty, size, color }, i) => (
                      <div className="line" key={p.id + size + color}>
                        <Link to={'/product/' + p.id}>
                          <Flat p={p} width={280} />
                        </Link>
                        <div>
                          <Link to={'/product/' + p.id} className="line-title">
                            {p.name}
                          </Link>
                          <p>
                            {color} · {size}
                          </p>
                          <div className="stepper">
                            <button
                              type="button"
                              aria-label={'Decrease ' + p.name + ' quantity'}
                              disabled={qty === 1}
                              onClick={() => change(i, qty - 1)}
                            >
                              <Icon name="minus" />
                            </button>
                            <span aria-live="polite">{qty}</span>
                            <button
                              type="button"
                              aria-label={'Increase ' + p.name + ' quantity'}
                              onClick={() => change(i, qty + 1)}
                            >
                              <Icon name="plus" />
                            </button>
                          </div>
                        </div>
                        <div className="bag-line-end">
                          <span>{money(qty * p.price)}</span>
                          <button type="button" className="underline" onClick={() => change(i, 0)}>
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="subtotal">
                    <div className="row" aria-live="polite">
                      <span>Subtotal</span>
                      <span>{money(pricing.subtotal)}</span>
                    </div>
                    {pricing.bundleDiscount > 0 && (
                      <div className="row discount-row">
                        <span>Polo bundle ({pricing.bundlePairs * 2} for {money(pricing.bundlePairs * POLO_BUNDLE_PAIR_PRICE)})</span>
                        <span>−{money(pricing.bundleDiscount)}</span>
                      </div>
                    )}
                    <div className="row">
                      <strong>Estimated total</strong>
                      <strong>{money(pricing.discountedSubtotal)} INR</strong>
                    </div>
                    <Link className="solid" to="/checkout">
                      <span>Checkout preview</span>
                      <Icon name="right" />
                    </Link>
                    <button type="button" className="underline subtotal-note" onClick={() => open(null)}>
                      Continue shopping
                    </button>
                  </div>
                </>
              )}
            </>
          ) : panel === 'Shop' || panel === 'Menu' ? (
            <nav className="menu" aria-label="Browse">
              {categories.map((c) => (
                <Link key={c} to={categoryPath(c)}>
                  <span>{c}</span>
                  <Icon name="upRight" />
                </Link>
              ))}
              {panel === 'Menu' && (
                <>
                  <Link to="/shop/best-sellers">
                    <span>Best Sellers</span>
                    <Icon name="upRight" />
                  </Link>
                  <Link to="/lookbook">
                    <span>Lookbook</span>
                    <Icon name="upRight" />
                  </Link>
                  <Link to="/about">
                    <span>About</span>
                    <Icon name="upRight" />
                  </Link>
                  <a href={STORE_INFO.whatsappHref} target="_blank" rel="noopener noreferrer">
                    <span>WhatsApp support</span>
                    <Icon name="upRight" />
                  </a>
                </>
              )}
            </nav>
          ) : panel === 'Size guide' ? (
            <SizeGuidePanel />
          ) : panel === 'Privacy' ? (
            <div className="information">
              <p>
                Your shopping bag is stored locally in your browser so your selections stay saved
                across reloads. Remove items anytime or clear browser storage to reset.
              </p>
              <p>
                For privacy inquiries, contact{' '}
                <a href={`mailto:${STORE_INFO.email}`} className="underline">
                  {STORE_INFO.email}
                </a>
                .
              </p>
            </div>
          ) : (
            <div className="information">
              <p>
                <strong>Free shipping</strong> on orders above {money(FREE_SHIPPING_THRESHOLD)}.
                Orders process within 1–3 business days.
              </p>
              <p>
                Estimated delivery: 3–7 business days across India and 7–14 business days
                internationally. Partial COD and online payments are supported.
              </p>
              <p>
                <strong>3-day returns:</strong> Unworn items with tags and original packaging can be
                returned or exchanged within 3 days of delivery. Report damaged or incorrect items
                within 24 hours with clear photos or an unboxing video.
              </p>
              <p>
                Direct support:{' '}
                <a href={STORE_INFO.whatsappHref} target="_blank" rel="noopener noreferrer" className="underline">
                  WhatsApp {STORE_INFO.phone}
                </a>{' '}
                · {STORE_INFO.email}
              </p>
            </div>
          )}
        </Drawer>
      )}
      <ScrollRestoration />
    </>
  )
}

function Drawer({
  title,
  placement = 'right',
  close,
  children,
}: {
  title: string
  placement?: 'right' | 'top'
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector('input')?.focus()
    return () => dialog.close()
  }, [])
  useDrawerMotion(ref, placement)
  return (
    <dialog
      ref={ref}
      className={placement === 'top' ? 'drawer-top' : undefined}
      aria-labelledby="drawer-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="drawer">
        <div className="row drawer-title">
          <h2 id="drawer-title">{title}</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function Search() {
  const [query, set] = useState('')
  const matches = searchPieces(query)
  return (
    <>
      <input
        type="search"
        placeholder="Search co-ords, satin, polo, joggers..."
        aria-label="Search HEGGEE catalog"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      <p role="status" className="muted" style={{ fontSize: '0.84rem', marginBottom: '8px' }}>
        {!query
          ? `All ${pieces.length} styles`
          : matches.length
            ? matches.length + (matches.length === 1 ? ' match' : ' matches')
            : 'Nothing found. Try “co-ord”, “satin”, “cargo”, or “waffle”.'}
      </p>
      {matches.map((p) => (
        <Link className="line result" key={p.id} to={'/product/' + p.id}>
          <Flat p={p} width={220} lazy />
          <div>
            <span className="line-title">{p.name}</span>
            <p>
              {p.color} · {p.category}
            </p>
          </div>
          <span className="bag-line-end">{money(p.price)}</span>
        </Link>
      ))}
    </>
  )
}

function SavedPanel({
  wishlist,
  toggleWish,
}: {
  wishlist: string[]
  toggleWish: (id: string) => void
}) {
  const savedItems = wishlist.map((id) => product(id)).filter((p): p is Product => Boolean(p))
  if (savedItems.length === 0) {
    return (
      <div className="bag-empty">
        <p>No saved pieces yet. Tap the heart on any item to keep it here for later.</p>
        <Link to="/shop" className="solid">
          <span>Browse all {pieces.length} styles</span>
          <Icon name="right" />
        </Link>
      </div>
    )
  }
  return (
    <div className="bag-lines">
      {savedItems.map((p) => (
        <div className="line" key={p.id}>
          <Link to={'/product/' + p.id}>
            <Flat p={p} width={240} lazy />
          </Link>
          <div>
            <Link to={'/product/' + p.id} className="line-title">
              {p.name}
            </Link>
            <p>
              {p.color} · {p.category}
            </p>
          </div>
          <div className="bag-line-end">
            <span>{money(p.price)}</span>
            <button type="button" className="underline" onClick={() => toggleWish(p.id)}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

function SizeGuidePanel() {
  const [tab, setTab] = useState<'tops' | 'bottoms' | 'nightwear'>('tops')
  const rows =
    tab === 'tops'
      ? [
          ['S', '36–38', '26'],
          ['M', '38–40', '27'],
          ['L', '40–42', '28'],
          ['XL', '42–44', '29'],
          ['2XL', '44–46', '30'],
          ['3XL', '46–48', '31'],
        ]
      : tab === 'bottoms'
        ? [
            ['S', '28–30', '39'],
            ['M', '30–32', '40'],
            ['L', '32–34', '41'],
            ['XL', '34–36', '42'],
            ['2XL', '36–38', '42.5'],
            ['3XL', '38–40', '43'],
          ]
        : [
            ['S', '34–36', '28–30'],
            ['M', '36–38', '30–32'],
            ['L', '38–40', '32–34'],
            ['XL', '40–42', '34–36'],
            ['2XL', '42–44', '36–38'],
            ['3XL', '44–46', '38–40'],
          ]

  return (
    <div className="information">
      <div className="size-tabs" role="group" aria-label="Size chart category">
        <button type="button" aria-pressed={tab === 'tops'} onClick={() => setTab('tops')}>
          Tops &amp; Co-Ords
        </button>
        <button type="button" aria-pressed={tab === 'bottoms'} onClick={() => setTab('bottoms')}>
          Joggers &amp; Cargos
        </button>
        <button
          type="button"
          aria-pressed={tab === 'nightwear'}
          onClick={() => setTab('nightwear')}
        >
          Nightwear
        </button>
      </div>
      <p>
        {tab === 'tops'
          ? 'Measure around the fullest part of your chest for shirts, polos, waffle knits, and co-ord tops.'
          : tab === 'bottoms'
            ? 'Measure around your natural waist where drawstring joggers and utility cargos sit comfortably.'
            : 'Relaxed satin, chiffon, and striped cotton nightwear. Choose by bust/chest and waist.'}
      </p>
      <table>
        <thead>
          <tr>
            <th>Size</th>
            <th>{tab === 'bottoms' ? 'Waist (in)' : 'Chest / Bust (in)'}</th>
            <th>{tab === 'tops' ? 'Length (in)' : tab === 'bottoms' ? 'Outseam (in)' : 'Waist (in)'}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([s, col1, col2]) => (
            <tr key={s}>
              <th>{s}</th>
              <td>{col1}</td>
              <td>{col2}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Between sizes? Size up for a relaxed HEGGEE drape.</p>
    </div>
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: 'shop/:category?', element: <Shop /> },
      { path: 'product/:id', element: <ProductPage /> },
      { path: 'lookbook', element: <Lookbook /> },
      { path: 'about', element: <About /> },
      { path: 'checkout', element: <Checkout /> },
      { path: '*', element: <Missing /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
