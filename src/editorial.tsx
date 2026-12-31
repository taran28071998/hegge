import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import {
  filterByCollection,
  money,
  product,
  selectPieces,
  shopifyImg,
  type Product,
} from './collection'
import { Grid, Heading, Icon, Photo, Wordmark } from './ui'
import type { Store } from './main'

const imgOf = (id: string, index = 0) => product(id)?.images[index] || product(id)?.images[0] || ''

type HeroMode = 'split' | 'men' | 'women'

const menLooks = [
  { id: 'cloud-comfort-co-ords', tag: 'Co-Ord Sets', label: 'Cloud Comfort Co-Ord' },
  { id: 'black-minimal-co-ord-set', tag: 'Featured Edit', label: 'Black Minimal Co-Ord' },
  { id: 'brown-waffle-knit-full-sleeve-t-shirt', tag: 'Waffle Knit', label: 'Brown Waffle Full-Sleeve' },
]

const womenLooks = [
  { id: 'midnight-comfort-lounge-set', tag: 'Satin Nightwear', label: 'Midnight Navy Satin PJ' },
  { id: 'meraki-burgundy-satin-cotton-silk', tag: 'Best Seller', label: 'Burgundy Satin PJ Set' },
  { id: 'emerald-lace-night-set', tag: 'Chiffon Lace', label: 'Emerald Teal Lace Set' },
]

function HeroSplit() {
  const stageRef = useRef<HTMLDivElement>(null)
  const [split, setSplit] = useState(50)
  const [dragging, setDragging] = useState(false)
  const [menIdx, setMenIdx] = useState(0)
  const [womenIdx, setWomenIdx] = useState(0)

  const mode: HeroMode = split >= 68 ? 'men' : split <= 32 ? 'women' : 'split'
  const menLook = menLooks[menIdx]
  const womenLook = womenLooks[womenIdx]

  function updateFromClientX(clientX: number) {
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pct = ((clientX - rect.left) / rect.width) * 100
    setSplit(Math.max(14, Math.min(86, Math.round(pct * 10) / 10)))
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDragging(true)
    updateFromClientX(e.clientX)
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging) return
    updateFromClientX(e.clientX)
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging) return
    e.currentTarget.releasePointerCapture(e.pointerId)
    setDragging(false)
    if (split > 62) setSplit(80)
    else if (split < 38) setSplit(20)
    else setSplit(50)
  }

  function selectMode(next: HeroMode) {
    setDragging(false)
    setSplit(next === 'men' ? 82 : next === 'women' ? 18 : 50)
  }

  return (
    <div className="ed-split-wrap">
      <div className="ed-hero-bar">
        <div className="ed-mode-tabs" role="group" aria-label="Select collection view">
          <button
            type="button"
            aria-pressed={mode === 'men'}
            onClick={() => selectMode('men')}
          >
            Men · 35
          </button>
          <button
            type="button"
            aria-pressed={mode === 'split'}
            onClick={() => selectMode('split')}
          >
            Split View
          </button>
          <button
            type="button"
            aria-pressed={mode === 'women'}
            onClick={() => selectMode('women')}
          >
            Women · 31
          </button>
        </div>
        <p className="ed-drag-hint">Drag slider to compare Men &amp; Women</p>
      </div>

      <div
        ref={stageRef}
        className={`ed-split${dragging ? ' is-dragging' : ''}`}
        data-mode={mode}
        style={{ '--split': `${split}%` } as React.CSSProperties}
      >
        <div className="ed-split-pane ed-split-women" aria-label="Women collection preview">
          {womenLooks.map((look, i) => {
            const raw = imgOf(look.id, 0)
            return (
              <img
                key={look.id}
                src={shopifyImg(raw, 1100)}
                srcSet={`${shopifyImg(raw, 640)} 640w, ${shopifyImg(raw, 1100)} 1100w, ${shopifyImg(raw, 1600)} 1600w`}
                sizes="100vw"
                alt={`HEGGEE Women — ${look.label}`}
                className={`ed-split-img${i === womenIdx ? ' is-active' : ''}`}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'low'}
                referrerPolicy="no-referrer"
                draggable="false"
              />
            )
          })}
          <div className="ed-split-scrim" aria-hidden="true" />
          <div className="ed-split-caption is-right">
            <span className="ed-split-kicker">
              {womenLook.tag} · {womenLook.label}
            </span>
            <Link to="/shop/women" className="ed-split-cta">
              <strong>Women</strong>
              <span>
                Shop 31 <Icon name="upRight" />
              </span>
            </Link>
            <div className="ed-split-controls">
              <button
                type="button"
                className="ed-split-look-btn"
                onClick={() => setWomenIdx((i) => (i + 1) % womenLooks.length)}
                aria-label="Next women look"
              >
                0{womenIdx + 1} / 0{womenLooks.length} · Next look <Icon name="right" />
              </button>
              <Link to={`/product/${womenLook.id}`} className="ed-split-prod">
                View piece
              </Link>
            </div>
          </div>
        </div>

        <div className="ed-split-pane ed-split-men" aria-label="Men collection preview">
          {menLooks.map((look, i) => {
            const raw = imgOf(look.id, 0)
            return (
              <img
                key={look.id}
                src={shopifyImg(raw, 1100)}
                srcSet={`${shopifyImg(raw, 640)} 640w, ${shopifyImg(raw, 1100)} 1100w, ${shopifyImg(raw, 1600)} 1600w`}
                sizes="100vw"
                alt={`HEGGEE Men — ${look.label}`}
                className={`ed-split-img${i === menIdx ? ' is-active' : ''}`}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'low'}
                referrerPolicy="no-referrer"
                draggable="false"
              />
            )
          })}
          <div className="ed-split-scrim" aria-hidden="true" />
          <div className="ed-split-caption">
            <span className="ed-split-kicker">
              {menLook.tag} · {menLook.label}
            </span>
            <Link to="/shop/men" className="ed-split-cta">
              <strong>Men</strong>
              <span>
                Shop 35 <Icon name="upRight" />
              </span>
            </Link>
            <div className="ed-split-controls">
              <button
                type="button"
                className="ed-split-look-btn"
                onClick={() => setMenIdx((i) => (i + 1) % menLooks.length)}
                aria-label="Next men look"
              >
                0{menIdx + 1} / 0{menLooks.length} · Next look <Icon name="right" />
              </button>
              <Link to={`/product/${menLook.id}`} className="ed-split-prod">
                View piece
              </Link>
            </div>
          </div>
        </div>

        <div
          className="ed-split-handle"
          role="slider"
          tabIndex={0}
          aria-label="Slide left for Women or right for Men"
          aria-valuemin={14}
          aria-valuemax={86}
          aria-valuenow={Math.round(split)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSplit((v) => Math.max(14, v - 8))
            if (e.key === 'ArrowRight') setSplit((v) => Math.min(86, v + 8))
            if (e.key === 'Home') setSplit(18)
            if (e.key === 'End') setSplit(82)
          }}
        >
          <span className="ed-handle-knob" aria-hidden="true">
            <Icon name="left" stroke={2} />
            <Icon name="right" stroke={2} />
          </span>
        </div>
      </div>
    </div>
  )
}

export function Home() {
  const store = useOutletContext<Store | undefined>()
  const bestSellers = filterByCollection('best-sellers').slice(0, 8)
  const recentlyViewed = (store?.recentIds || [])
    .map((id) => product(id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 4)
  const nightwearGrid = selectPieces([
    'midnight-comfort-lounge-set',
    'emerald-lace-night-set',
    'black-satin-night-suit-set-shirt-shorts',
    'satin-stripe-night-suit-set',
  ])
  const topsGrid = selectPieces([
    'ivory-cream-shirt',
    'rust-orange-casual-polo-t-shirt',
    'brown-waffle-knit-full-sleeve-t-shirt',
    'beige-minimal-classic-polo-t-shirt',
  ])
  const joggersGrid = selectPieces([
    'black-cargo-joggers',
    'navy-blue-cargo-joggers',
    'onyx-black-jogger',
    'ivory-joggers',
  ])

  return (
    <>
      <section className="ed-hero" aria-label="HEGGEE campaign">
        <Wordmark className="ed-hero-wordmark" />
        <div className="ed-intro">
          <h1>Everyday co-ords, crisp shirts, waffle knits &amp; satin nightwear.</h1>
          <div className="ed-intro-meta">
            66 styles · Men &amp; Women
            <br />
            Free shipping above ₹1,999
          </div>
        </div>
        <HeroSplit />
      </section>

      <section className="home-section">
        <Heading title="Best sellers" to="/shop/best-sellers">
          View all
        </Heading>
        <Grid items={bestSellers} />
      </section>

      <section className="ed-poster">
        <div className="ed-poster-copy">
          <span className="ed-poster-kicker">Featured Edit · ₹1,999 Uniform Price</span>
          <h2 className="ed-poster-title">
            Co-Ord
            <br />
            Edit
          </h2>
          <div className="ed-poster-foot">
            <p>
              Twelve matching short-sleeve shirt and bottom sets built for travel, weekends, and
              one-decision dressing.
            </p>
            <Link to="/shop/co-ords" className="arrow">
              Shop all 12 sets <Icon name="upRight" />
            </Link>
          </div>
        </div>
        <Link to="/shop/co-ords" className="ed-poster-media" aria-label="Explore Co-Ord Edit">
          <Photo
            src={imgOf('black-minimal-co-ord-set', 0)}
            alt="HEGGEE Black Minimal Co-Ord Set"
            sizes="(max-width: 740px) 100vw, 50vw"
          />
        </Link>
      </section>

      <section className="home-section">
        <Heading title="Shop by edit" to="/shop">
          All 66 styles
        </Heading>
        <div className="edit-grid">
          <Link to="/shop/co-ords" className="edit-card">
            <div className="edit-media">
              <Photo
                src={imgOf('co-ord-olive-green-cream', 0)}
                alt="Olive Green & Cream Co-Ord Set"
                sizes="(max-width:480px) 100vw, (max-width:1024px) 50vw, 25vw"
              />
            </div>
            <div className="edit-body">
              <h3>Co-Ord Sets</h3>
              <p>Twelve coordinated sets uniformly priced at ₹1,999.</p>
              <span className="arrow">
                Explore 12 <Icon name="upRight" />
              </span>
            </div>
          </Link>
          <Link to="/shop/satin" className="edit-card">
            <div className="edit-media">
              <Photo
                src={imgOf('satin-silk-plum-night-suit', 0)}
                alt="Plum Satin PJ Set"
                sizes="(max-width:480px) 100vw, (max-width:1024px) 50vw, 25vw"
              />
            </div>
            <div className="edit-body">
              <h3>Satin Nightwear</h3>
              <p>Lustrous pajama &amp; short sets in Noir, Navy, Plum &amp; Olive.</p>
              <span className="arrow">
                From {money(1999)} <Icon name="upRight" />
              </span>
            </div>
          </Link>
          <Link to="/shop/shirts" className="edit-card">
            <div className="edit-media">
              <Photo
                src={imgOf('ivory-cream-shirt', 0)}
                alt="Ivory Cream Shirt"
                sizes="(max-width:480px) 100vw, (max-width:1024px) 50vw, 25vw"
              />
            </div>
            <div className="edit-body">
              <h3>Minimal Shirts</h3>
              <p>Six short-sleeve button-ups tailored in relaxed fits.</p>
              <span className="arrow">
                All 6 · {money(1190)} <Icon name="upRight" />
              </span>
            </div>
          </Link>
          <Link to="/shop/joggers" className="edit-card">
            <div className="edit-media">
              <Photo
                src={imgOf('black-cargo-joggers', 0)}
                alt="Black Cargo Joggers"
                sizes="(max-width:480px) 100vw, (max-width:1024px) 50vw, 25vw"
              />
            </div>
            <div className="edit-body">
              <h3>Cargo &amp; Joggers</h3>
              <p>Eighteen relaxed sweatpants &amp; wide-leg utility cargos.</p>
              <span className="arrow">
                From {money(1499)} <Icon name="upRight" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      <section className="story-band">
        <Link to="/shop/night-suits" className="story-media" aria-label="Explore Night Suits">
          <Photo
            src={imgOf('meraki-burgundy-satin-cotton-silk', 0)}
            alt="HEGGEE Burgundy Satin PJ Set"
            sizes="(max-width: 740px) 100vw, 48vw"
          />
        </Link>
        <div className="story-copy">
          <p className="section-kicker">Evenings &amp; Lounge</p>
          <h2>Satin &amp; chiffon</h2>
          <p>
            Fourteen silhouettes across fluid satin PJ sets, semi-sheer chiffon lace sets, and
            soft cotton stripes. Offered in inclusive sizing from S through 3XL.
          </p>
          <Link to="/shop/night-suits" className="arrow">
            Explore night suits <Icon name="upRight" />
          </Link>
        </div>
      </section>

      <section className="home-section">
        <Grid items={nightwearGrid} />
      </section>

      <section className="story-band flip">
        <div className="story-copy">
          <p className="section-kicker">Bundle Offer · 2 for {money(1999)}</p>
          <h2>Shirts, polos &amp; waffle knits</h2>
          <p>
            Crisp button-ups at {money(1190)}, honeycomb waffle full-sleeves at {money(1499)}, and
            Signature Polos — pair any two polos for {money(1999)} automatically in your bag.
          </p>
          <Link to="/shop/polos" className="arrow">
            Shop polos &amp; shirts <Icon name="upRight" />
          </Link>
        </div>
        <Link to="/shop/polos" className="story-media" aria-label="Explore Polos & Shirts">
          <Photo
            src={imgOf('brown-waffle-knit-full-sleeve-t-shirt', 0)}
            alt="HEGGEE Brown Waffle Knit Full Sleeve T-Shirt"
            sizes="(max-width: 740px) 100vw, 48vw"
          />
        </Link>
      </section>

      <section className="home-section">
        <Grid items={topsGrid} />
      </section>

      <section className="home-section">
        <Heading title="Cargo & joggers" to="/shop/joggers">
          View all 18
        </Heading>
        <Grid items={joggersGrid} />
      </section>

      {recentlyViewed.length > 0 && (
        <section className="home-section">
          <Heading title="Recently viewed" to="/shop">
            Browse all
          </Heading>
          <Grid items={recentlyViewed} />
        </section>
      )}
    </>
  )
}

export function Lookbook() {
  return (
    <div className="book">
      <div className="book-head">
        <h1>Lookbook</h1>
        <p>
          HEGGEE Archive ’26
          <br />
          Men’s &amp; Women’s Study
        </p>
      </div>

      <div className="book-hero">
        <Link to="/product/sky-blue-white-co-ord-set" className="book-tile">
          <Photo
            src={imgOf('sky-blue-white-co-ord-set', 0)}
            alt="Sky Blue & White Co-Ord Set"
            sizes="(max-width: 740px) 100vw, 33vw"
            eager
          />
          <span>Sky Blue &amp; White Co-Ord · {money(1999)}</span>
        </Link>
        <Link to="/product/dark-olive-co-ord-set" className="book-tile">
          <Photo
            src={imgOf('dark-olive-co-ord-set', 0)}
            alt="Dark Olive Co-Ord Set"
            sizes="(max-width: 740px) 100vw, 33vw"
            eager
          />
          <span>Dark Olive Co-Ord · {money(1999)}</span>
        </Link>
        <Link to="/product/cream-minimal-co-ord-set" className="book-tile">
          <Photo
            src={imgOf('cream-minimal-co-ord-set', 0)}
            alt="Cream Minimal Co-Ord Set"
            sizes="(max-width: 740px) 100vw, 33vw"
            eager
          />
          <span>Cream Minimal Co-Ord · {money(1999)}</span>
        </Link>
      </div>

      <section className="book-spread">
        <div className="book-spread-copy">
          <h2>Tonal texture &amp; sharp sets</h2>
          <p>
            Soft geometric basketweave paired with relaxed drawstring shorts—minimal statements built
            for warm days and effortless packing.
          </p>
          <Link to="/shop/co-ords" className="arrow">
            Shop Co-Ords <Icon name="upRight" />
          </Link>
        </div>
        <div className="book-pair">
          <Link to="/product/sand-maze-co-ord-set" className="book-tile">
            <Photo
              src={imgOf('sand-maze-co-ord-set', 0)}
              alt="Sand Maze Co-Ord Set"
              sizes="(max-width: 740px) 50vw, 28vw"
            />
            <span>Sand Maze Co-Ord · {money(1999)}</span>
          </Link>
          <Link to="/product/pink-maze-co-ord-set" className="book-tile">
            <Photo
              src={imgOf('pink-maze-co-ord-set', 0)}
              alt="Pink Maze Co-Ord Set"
              sizes="(max-width: 740px) 50vw, 28vw"
            />
            <span>Pink Maze Co-Ord · {money(1999)}</span>
          </Link>
        </div>
      </section>

      <section className="book-spread reverse">
        <div className="book-pair">
          <Link to="/product/midnight-comfort-lounge-set" className="book-tile">
            <Photo
              src={imgOf('midnight-comfort-lounge-set', 0)}
              alt="Midnight Navy Satin PJ Set"
              sizes="(max-width: 740px) 50vw, 28vw"
            />
            <span>Midnight Navy Satin · {money(2299)}</span>
          </Link>
          <Link to="/product/emerald-lace-night-set" className="book-tile">
            <Photo
              src={imgOf('emerald-lace-night-set', 0)}
              alt="Chiffon Lace Set - Emerald Teal"
              sizes="(max-width: 740px) 50vw, 28vw"
            />
            <span>Chiffon Lace Emerald · {money(1499)}</span>
          </Link>
        </div>
        <div className="book-spread-copy">
          <h2>Satin drape &amp; lace trim</h2>
          <p>
            Rich midnight satin and sheer chiffon lace trimmed with scalloped detail—elevated
            sleepwear crafted for rest and slow mornings.
          </p>
          <Link to="/shop/night-suits" className="arrow">
            Shop Night Suits <Icon name="upRight" />
          </Link>
        </div>
      </section>

      <section className="book-spread">
        <div className="book-spread-copy">
          <h2>Waffle knits &amp; signature polos</h2>
          <p>
            Layering staples designed to anchor any trouser or denim. Pair any two Signature Polos
            for {money(1999)} automatically at checkout.
          </p>
          <Link to="/shop/polos" className="arrow">
            Shop Polos &amp; Waffles <Icon name="upRight" />
          </Link>
        </div>
        <div className="book-pair">
          <Link to="/product/brown-waffle-knit-full-sleeve-t-shirt" className="book-tile">
            <Photo
              src={imgOf('brown-waffle-knit-full-sleeve-t-shirt', 0)}
              alt="Brown Waffle Knit Full Sleeve T-Shirt"
              sizes="(max-width: 740px) 50vw, 28vw"
            />
            <span>Brown Waffle Knit · {money(1499)}</span>
          </Link>
          <Link to="/product/rust-orange-casual-polo-t-shirt" className="book-tile">
            <Photo
              src={imgOf('rust-orange-casual-polo-t-shirt', 0)}
              alt="Signature Rust Orange Polo"
              sizes="(max-width: 740px) 50vw, 28vw"
            />
            <span>Signature Rust Polo · {money(1299)}</span>
          </Link>
        </div>
      </section>

      <div className="book-hero">
        <Link to="/product/navy-blue-cargo-joggers" className="book-tile">
          <Photo
            src={imgOf('navy-blue-cargo-joggers', 0)}
            alt="Navy Blue Cargo Joggers"
            sizes="(max-width: 740px) 100vw, 33vw"
          />
          <span>Navy Blue Cargo Joggers · {money(1548)}</span>
        </Link>
        <Link to="/product/satin-stripe-night-suit-set" className="book-tile">
          <Photo
            src={imgOf('satin-stripe-night-suit-set', 0)}
            alt="Mocha Stripe Set"
            sizes="(max-width: 740px) 100vw, 33vw"
          />
          <span>Mocha Stripe Set · {money(1899)}</span>
        </Link>
        <Link to="/product/beige-minimal-classic-polo-t-shirt" className="book-tile">
          <Photo
            src={imgOf('beige-minimal-classic-polo-t-shirt', 0)}
            alt="Signature Beige Polo"
            sizes="(max-width: 740px) 100vw, 33vw"
          />
          <span>Signature Beige Polo · {money(1299)}</span>
        </Link>
      </div>

      <Link className="closing-link" to="/shop">
        <span>Browse all 66 styles</span>
        <Icon name="upRight" />
      </Link>
    </div>
  )
}
