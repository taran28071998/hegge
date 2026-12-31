import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useOutletContext, useParams, useSearchParams } from 'react-router-dom'
import {
  calculatePricing,
  categories,
  categoryPath,
  discountPercent,
  filterByCollection,
  findVariant,
  FREE_SHIPPING_THRESHOLD,
  getCollectionMeta,
  isPoloBundleEligible,
  isSizeAvailable,
  menSubFilters,
  money,
  POLO_BUNDLE_PAIR_PRICE,
  product,
  relatedPieces,
  subCollectionsFor,
  STORE_INFO,
  whatsappOrderHref,
  whatsappProductHref,
  whatsappRestockHref,
  womenSubFilters,
  type Product,
} from './collection'
import { Flat, Grid, Gallery, Heading, Icon, Photo, Price } from './ui'
import type { Store } from './main'

export function Missing() {
  return (
    <section className="empty">
      <h1>Page unavailable</h1>
      <Link to="/shop" className="arrow">
        Explore all 66 styles <Icon name="right" />
      </Link>
    </section>
  )
}

export function Shop() {
  const { category } = useParams()
  const [params, set] = useSearchParams()
  const meta = getCollectionMeta(category)
  if (!meta) return <Missing />

  const activeSlug = category || 'all'
  const sub = params.get('sub')
  const sort = params.get('sort')
  const sizeFilter = params.get('size')
  const priceFilter = params.get('price')

  let items = filterByCollection(category, sub)
  if (sizeFilter) {
    items = items.filter((p) => isSizeAvailable(p, sizeFilter, p.color) && p.sizes.includes(sizeFilter))
  }
  if (priceFilter === 'under-1500') items = items.filter((p) => p.price < 1500)
  else if (priceFilter === '1500-2000') items = items.filter((p) => p.price >= 1500 && p.price <= 2000)
  else if (priceFilter === 'above-2000') items = items.filter((p) => p.price > 2000)

  if (sort === 'asc' || sort === 'desc') {
    items.sort((a, b) => (sort === 'asc' ? 1 : -1) * (a.price - b.price))
  } else if (sort === 'discount') {
    items.sort((a, b) => discountPercent(b) - discountPercent(a))
  }

  const lineSubFilters =
    activeSlug === 'men' ? menSubFilters : activeSlug === 'women' ? womenSubFilters : []
  const collectionSubLinks = lineSubFilters.length ? [] : subCollectionsFor(meta.parent || category)

  function updateParam(next: {
    sort?: string | null
    sub?: string | null
    size?: string | null
    price?: string | null
  }) {
    const updated = new URLSearchParams(params)
    for (const [key, val] of Object.entries(next)) {
      if (val) updated.set(key, val)
      else updated.delete(key)
    }
    set(updated)
  }

  const hasExtraFilters = Boolean(sub || sizeFilter || priceFilter)

  return (
    <section className="shop">
      <div className="shop-head row">
        <h1>{meta.label}</h1>
        <span className="muted shop-count">{items.length} styles</span>
      </div>
      {meta.description && <p className="shop-desc">{meta.description}</p>}

      <div className="filters">
        <nav aria-label="Collection">
          {categories.map((c) => {
            const target = categoryPath(c)
            const slug = c === 'Shop all' ? 'all' : c.toLowerCase().replaceAll(/\s+/g, '-')
            const current = activeSlug === slug || meta.parent === slug
            return (
              <Link key={c} to={target} aria-current={current ? 'page' : undefined}>
                {c}
              </Link>
            )
          })}
        </nav>
        <div className="filter-controls">
          <label>
            {sizeFilter ? `Size ${sizeFilter}` : 'Size'} <Icon name="down" />
            <select
              aria-label="Filter by size"
              value={sizeFilter || ''}
              onChange={(e) => updateParam({ size: e.target.value || null })}
            >
              <option value="">All sizes</option>
              {['S', 'M', 'L', 'XL', '2XL', '3XL'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            {priceFilter === 'under-1500'
              ? 'Under ₹1,500'
              : priceFilter === '1500-2000'
                ? '₹1,500–₹2,000'
                : priceFilter === 'above-2000'
                  ? 'Above ₹2,000'
                  : 'Price'}{' '}
            <Icon name="down" />
            <select
              aria-label="Filter by price"
              value={priceFilter || ''}
              onChange={(e) => updateParam({ price: e.target.value || null })}
            >
              <option value="">All prices</option>
              <option value="under-1500">Under ₹1,500</option>
              <option value="1500-2000">₹1,500 – ₹2,000</option>
              <option value="above-2000">Above ₹2,000</option>
            </select>
          </label>
          <label>
            {sort === 'asc'
              ? 'Lowest first'
              : sort === 'desc'
                ? 'Highest first'
                : sort === 'discount'
                  ? 'Biggest savings'
                  : 'Sort by'}{' '}
            <Icon name="down" />
            <select
              aria-label="Sort by"
              value={sort || ''}
              onChange={(e) => updateParam({ sort: e.target.value || null })}
            >
              <option value="">Featured</option>
              <option value="asc">Price: lowest first</option>
              <option value="desc">Price: highest first</option>
              <option value="discount">Biggest savings</option>
            </select>
          </label>
        </div>
      </div>

      {lineSubFilters.length > 0 && (
        <div className="subfilters" role="group" aria-label={`Filter ${meta.label} styles`}>
          <button
            type="button"
            aria-pressed={!sub}
            onClick={() => updateParam({ sub: null })}
          >
            All {meta.label}
          </button>
          {lineSubFilters.map((f) => (
            <button
              key={f.slug}
              type="button"
              aria-pressed={sub === f.slug}
              onClick={() => updateParam({ sub: f.slug })}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {collectionSubLinks.length > 0 && (
        <nav className="subfilters" aria-label="Sub-collections">
          <Link
            to={'/shop/' + (meta.parent || category)}
            aria-current={activeSlug === (meta.parent || category) ? 'page' : undefined}
          >
            All {getCollectionMeta(meta.parent || category)?.label}
          </Link>
          {collectionSubLinks.map((subCol) => (
            <Link
              key={subCol.slug}
              to={'/shop/' + subCol.slug}
              aria-current={activeSlug === subCol.slug ? 'page' : undefined}
            >
              {subCol.label}
            </Link>
          ))}
        </nav>
      )}

      {items.length === 0 ? (
        <div className="empty">
          <p className="muted">No styles match these filters.</p>
          {hasExtraFilters && (
            <button
              type="button"
              className="underline"
              onClick={() => updateParam({ sub: null, size: null, price: null })}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <Grid items={items} />
      )}
    </section>
  )
}

export function ProductPage() {
  const { id } = useParams()
  const p = product(id)
  return p ? <ProductView key={id} p={p} /> : <Missing />
}

function ProductView({ p }: { p: Product }) {
  const { open, add, wishlist, toggleWish, recentIds, recordView } = useOutletContext<Store>()
  const hasMultipleSizes = p.sizes.length > 1
  const [color, chooseColor] = useState(p.color)
  const [size, chooseSize] = useState(hasMultipleSizes ? '' : p.sizes[0])
  const [error, warn] = useState('')
  const [pincode, setPincode] = useState('')
  const [pinResult, setPinResult] = useState<{ ok: boolean; text: string } | null>(null)
  const related = relatedPieces(p, 4)
  const saved = wishlist.includes(p.id)
  const recentlyViewed = recentIds
    .filter((rid) => rid !== p.id)
    .map((rid) => product(rid))
    .filter((item): item is Product => Boolean(item))
    .slice(0, 4)

  useEffect(() => {
    recordView(p.id)
  }, [p.id, recordView])

  const selectedVariant = size ? findVariant(p, size, color) : undefined
  const selectedAvailable = size ? isSizeAvailable(p, size, color) : true
  const soldOutSizes = p.sizes.filter((s) => !isSizeAvailable(p, s, color))
  const hasSoldOut = soldOutSizes.length > 0

  function checkPincode(e: FormEvent) {
    e.preventDefault()
    const clean = pincode.replaceAll(/\D/g, '')
    if (!/^[1-9]\d{5}$/.test(clean)) {
      setPinResult({ ok: false, text: 'Enter a valid 6-digit Indian pincode.' })
      return
    }
    const metro = ['11', '12', '20', '30', '38', '40', '41', '50', '56', '60', '70'].includes(
      clean.slice(0, 2),
    )
    setPinResult({
      ok: true,
      text: metro
        ? `Estimated delivery in 3–5 business days to ${clean}. Partial COD & UPI available (verified at checkout).`
        : `Estimated delivery in 5–7 business days to ${clean}. Partial COD & UPI available (verified at checkout).`,
    })
  }

  const slides = p.images.map((url, idx) => (
    <Photo
      key={url}
      src={url}
      alt={`${p.name} — view ${idx + 1}`}
      sizes="(max-width:740px) 100vw, 56vw"
      eager={idx === 0}
    />
  ))

  const thumbs = p.images.map((url, idx) => ({
    src: url,
    alt: `${p.name} thumbnail ${idx + 1}`,
  }))

  function handleAdd() {
    if (!size) {
      warn('Select a size before adding to bag.')
      return
    }
    if (!selectedAvailable) {
      warn(`Size ${size} is currently sold out. Please select another size.`)
      return
    }
    add(p, size, color, selectedVariant?.variantId)
  }

  return (
    <>
      <div className="product-shell">
        <div className="product">
          <Gallery label={p.name + ' imagery'} slides={slides} thumbs={thumbs} />
          <section className="product-panel">
            <div className="row breadcrumb">
              <Link className="arrow" to={categoryPath(p.line)}>
                <Icon name="left" />
                {p.line}
              </Link>
              <span className="muted">{p.category}</span>
            </div>

            <div className="pdp-title-row">
              <h1>{p.name}</h1>
              <button
                type="button"
                className={saved ? 'pdp-wish-btn is-saved' : 'pdp-wish-btn'}
                aria-pressed={saved}
                aria-label={saved ? `Remove ${p.name} from saved` : `Save ${p.name}`}
                onClick={() => toggleWish(p.id)}
              >
                <Icon name="heart" filled={saved} />
              </button>
            </div>

            <div className="row product-meta">
              <span>{color}</span>
              <Price p={p} />
            </div>

            <p className="tax-note muted">
              Inclusive of all taxes · Free shipping above {money(FREE_SHIPPING_THRESHOLD)}
            </p>

            {isPoloBundleEligible(p) && (
              <div className="bundle-callout">
                <strong>Bundle Offer:</strong> Pair any 2 Signature Polos for{' '}
                {money(POLO_BUNDLE_PAIR_PRICE)} — applied automatically in your bag.
              </div>
            )}

            <p className="product-desc">{p.description}</p>

            {p.colors && p.colors.length > 1 && (
              <>
                <div className="row option-label">
                  <span>Colour</span>
                  <span className="muted">{color}</span>
                </div>
                <div className="sizes" role="group" aria-label="Select colour">
                  {p.colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={color === c}
                      onClick={() => {
                        chooseColor(c)
                        warn('')
                        if (size && !isSizeAvailable(p, size, c)) chooseSize('')
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}

            {hasMultipleSizes && (
              <div className="row option-label">
                <span>Size</span>
                <button type="button" className="underline" onClick={() => open('Size guide')}>
                  Size guide
                </button>
              </div>
            )}
            <div className="sizes" role="group" aria-label="Select size">
              {hasMultipleSizes
                ? p.sizes.map((s) => {
                    const available = isSizeAvailable(p, s, color)
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={!available}
                        aria-label={!available ? `${s} — Sold out` : s}
                        className={!available ? 'size-sold-out' : undefined}
                        aria-pressed={size === s && available}
                        onClick={() => {
                          if (!available) return
                          chooseSize(s)
                          warn('')
                        }}
                      >
                        {s}
                      </button>
                    )
                  })
                : p.sizes[0]}
            </div>

            {hasSoldOut && (
              <div className="restock-box">
                <span>
                  Sold out in size <strong>{soldOutSizes.join(', ')}</strong>
                </span>
                <a
                  href={whatsappRestockHref(p, soldOutSizes[0], color)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Notify me on WhatsApp
                </a>
              </div>
            )}

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <div className="pdp-actions">
              <button type="button" className="solid" onClick={handleAdd}>
                <span>
                  {size ? `Add ${size} to bag · ${money(p.price)}` : `Add to bag · ${money(p.price)}`}
                </span>
                <Icon name="plus" />
              </button>
              <a
                href={whatsappProductHref(p, size, color)}
                target="_blank"
                rel="noopener noreferrer"
                className="ghost-btn"
              >
                Ask on WhatsApp about fit <Icon name="upRight" />
              </a>
            </div>

            <div className="pincode-box">
              <span className="pincode-label">Check delivery &amp; COD estimate</span>
              <form className="pincode-form" onSubmit={checkPincode}>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit pincode"
                  aria-label="Enter 6-digit Indian pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replaceAll(/\D/g, '').slice(0, 6))}
                />
                <button type="submit">Check</button>
              </form>
              {pinResult && (
                <p
                  className={pinResult.ok ? 'pincode-result' : 'pincode-result is-error'}
                  role="status"
                >
                  {pinResult.ok && <Icon name="check" stroke={2} />}
                  <span>{pinResult.text}</span>
                </p>
              )}
            </div>

            <ul className="perks-list">
              <li>Partial COD &amp; UPI payments available</li>
              <li>Easy 3-day returns &amp; size exchanges</li>
              <li>Dispatched in 1–3 business days across India</li>
            </ul>

            <details open>
              <summary>
                Key features &amp; fit
                <Icon name="plus" />
              </summary>
              <p>{p.detail}</p>
            </details>
            <details>
              <summary>
                Shipping &amp; returns
                <Icon name="plus" />
              </summary>
              <p>
                Free shipping on orders above {money(FREE_SHIPPING_THRESHOLD)}. Delivery takes 3–7
                business days within India and 7–14 business days internationally. Returns accepted
                within 3 days of delivery; report any damaged or incorrect item within 24 hours.
              </p>
            </details>
            <button type="button" className="service" onClick={() => open('Shipping & returns')}>
              Full delivery &amp; exchange policy
              <Icon name="upRight" />
            </button>
          </section>
        </div>

        <div className="mobile-sticky-cta">
          <div>
            <strong>{money(p.price)}</strong>
            <div className="muted" style={{ fontSize: '0.76rem' }}>
              {size ? `Size ${size}` : 'Select size'}
            </div>
          </div>
          <button type="button" className="solid" onClick={handleAdd}>
            <span>Add to bag</span>
          </button>
        </div>
      </div>

      <section className="pdp-related">
        <Heading
          title="You may also like"
          to={categoryPath(p.category === 'Co-Ords' ? 'Co-Ords' : p.line)}
        >
          View collection
        </Heading>
        <Grid items={related} />
      </section>

      {recentlyViewed.length > 0 && (
        <section className="pdp-related">
          <Heading title="Recently viewed" to="/shop">
            Browse all
          </Heading>
          <Grid items={recentlyViewed} />
        </section>
      )}
    </>
  )
}

export function Checkout() {
  const { lines, pricing, open } = useOutletContext<Store>()
  const location = useLocation()
  const [reviewed, setReviewed] = useState(false)

  if (!lines.length)
    return (
      <section className="empty">
        <h1>Your bag is empty</h1>
        <Link to="/shop" className="underline">
          Browse all 66 styles
        </Link>
      </section>
    )

  const shopifyCartPermalink =
    `${STORE_INFO.site}/cart/` + lines.map((l) => `${l.variantId}:${l.qty}`).join(',')

  return (
    <section key={location.key} className="checkout">
      <h1>Order summary</h1>
      <div className="checkout-grid">
        <div>
          {lines.map(({ p, size, color, qty, variantId }) => (
            <div className="line" key={p.id + size + color}>
              <Flat p={p} width={300} />
              <div>
                <Link to={'/product/' + p.id} className="line-title">
                  {p.name}
                </Link>
                <p>
                  {color} · {size} · Qty {qty}
                </p>
                <p>Variant #{variantId}</p>
              </div>
              <span className="bag-line-end">{money(qty * p.price)}</span>
            </div>
          ))}
          <div className="summary-totals">
            <div className="row">
              <span className="muted">Subtotal</span>
              <span>{money(pricing.subtotal)}</span>
            </div>
            {pricing.bundleDiscount > 0 && (
              <div className="row discount-row">
                <span>
                  Signature Polo bundle ({pricing.bundlePairs * 2} for{' '}
                  {money(pricing.bundlePairs * POLO_BUNDLE_PAIR_PRICE)})
                </span>
                <span>−{money(pricing.bundleDiscount)}</span>
              </div>
            )}
            <div className="row">
              <span className="muted">Shipping (India)</span>
              <span>{pricing.shipping === 0 ? 'FREE' : money(pricing.shipping)}</span>
            </div>
            <div className="row grand-row">
              <strong>Total</strong>
              <strong>{money(pricing.grandTotal)} INR</strong>
            </div>
            <button type="button" className="underline" onClick={() => open('Bag')}>
              Update bag
            </button>
          </div>
        </div>

        <article className="checkout-card">
          <h2>{reviewed ? 'Preview complete' : 'Checkout preview'}</h2>
          <p>
            {reviewed
              ? `No payment was charged. All ${lines.reduce((n, l) => n + l.qty, 0)} selected item(s) remain saved locally in your bag with their Shopify variant IDs prepared for checkout.`
              : `This storefront runs in preview mode with real Shopify variant IDs mapped to every line item. Live UPI, card, and Partial COD checkout is ready to connect to heggee.com whenever you wish.`}
          </p>
          <div className="variant-readout">
            Shopify cart permalink ready ({lines.length} line{lines.length === 1 ? '' : 's'}):
            <br />
            {shopifyCartPermalink}
          </div>
          <div className="checkout-actions">
            <a
              href={shopifyCartPermalink}
              target="_blank"
              rel="noopener noreferrer"
              className="solid"
            >
              <span>Checkout on heggee.com</span>
              <Icon name="upRight" />
            </a>
            {reviewed ? (
              <Link to="/shop" className="ghost-btn">
                Continue shopping <Icon name="right" />
              </Link>
            ) : (
              <button type="button" className="ghost-btn" onClick={() => setReviewed(true)}>
                Mark preview complete
              </button>
            )}
            <a
              href={whatsappOrderHref(lines, pricing)}
              target="_blank"
              rel="noopener noreferrer"
              className="ghost-btn"
            >
              Order help on WhatsApp <Icon name="upRight" />
            </a>
          </div>
        </article>
      </div>
    </section>
  )
}
