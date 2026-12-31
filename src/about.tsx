import { Link } from 'react-router-dom'
import { pieces, product, STORE_INFO } from './collection'
import { BrandMark, Gallery, Icon, Photo } from './ui'

const imgOf = (id: string, index = 0) => product(id)?.images[index] || product(id)?.images[0] || ''

const pillars = [
  [
    '01',
    'Complete sets, effortless dressing',
    'Our Co-Ord Edit pairs short-sleeve button-up shirts with matching drawstring bottoms or textured shorts — uniformly priced at ₹1,999.',
    'Twelve restrained shades spanning Black Minimal, Cloud Comfort, Sand Maze, and Olive Green & Cream.',
  ],
  [
    '02',
    'Refined everyday staples',
    'Mix and match six short-sleeve shirts (₹1,190), three Signature polos (₹1,299 — or any 2 for ₹1,999), waffle knit full-sleeve tees (₹1,499), and graphic tees.',
    'Ground every look with relaxed drawstring joggers, panelled track pants, or wide-leg utility cargos.',
  ],
  [
    '03',
    'Elevated nightwear & lounge',
    'Our women’s line unites lustrous satin PJ sets, semi-sheer chiffon lace shirt-and-shorts sets, relaxed stripe cotton sets, oversized tees, and cargo joggers.',
    'Inclusive sizing across S through 3XL across core sleepwear and lounge silhouettes.',
  ],
]

const fabrics = [
  [
    'Satin & Chiffon',
    'midnight-comfort-lounge-set',
    'Fluid satin drapes smoothly across full-length pajama sets and short night suits, finished with notched collars and crisp contrast piping.',
    'Semi-sheer chiffon lace introduces scalloped detail across Emerald Teal, Wine, and Fuchsia Pink.',
  ],
  [
    'Waffle Knit',
    'brown-waffle-knit-full-sleeve-t-shirt',
    'Structured honeycomb waffle weave retains warmth without bulk, designed to wear cleanly on its own or layered beneath shirts.',
    'Available in Brown, Black, and White full-sleeve crewnecks with subtle tonal embroidery.',
  ],
  [
    'Fleece & Utility Twill',
    'navy-blue-cargo-joggers',
    'Relaxed loopback fleece and structured cargo blends create clean wide-leg drape with adjustable toggle hems.',
    'Flap utility pockets and elasticated drawstring waists balance comfort with daily utility.',
  ],
]

const serviceDetails = [
  [
    'Free shipping above ₹1,999',
    'Delivery',
    'Orders dispatch within 1–3 business days. Estimated arrival is 3–7 business days in India and 7–14 business days internationally.',
  ],
  [
    'Partial COD & online pay',
    'Payments',
    'Pay seamlessly via UPI, cards, net banking, or Partial Cash on Delivery across serviceable pincodes.',
  ],
  [
    '3-day returns & exchanges',
    'Returns',
    'Unworn items with tags and original packaging qualify within 3 days of delivery. Report damaged orders within 24 hours with photos.',
  ],
  [
    'Direct human support',
    'Contact',
    `Write to ${STORE_INFO.email} or message our team directly on WhatsApp at ${STORE_INFO.phone}.`,
  ],
]

export function About() {
  return (
    <div className="about">
      <div className="about-head">
        <h1>HEGGEE</h1>
        <BrandMark width={96} height={74} />
      </div>

      <nav className="contents" aria-label="About sections">
        <a href="#story">Our wardrobe</a>
        <a href="#materials">Fabrics</a>
        <a href="#policies">Service &amp; policies</a>
        <a href="#contact">Contact</a>
      </nav>

      <div className="about-lead">
        <Gallery
          label="HEGGEE collection highlights"
          slides={[
            <Photo
              key="coord"
              src={imgOf('cloud-comfort-co-ords', 0)}
              alt="Cloud Comfort Co-Ord Set"
              sizes="(max-width:740px) 100vw, 50vw"
              eager
            />,
            <Photo
              key="satin"
              src={imgOf('meraki-burgundy-satin-cotton-silk', 0)}
              alt="Burgundy Satin PJ Set"
              sizes="(max-width:740px) 100vw, 50vw"
              eager
            />,
            <Photo
              key="cargo"
              src={imgOf('black-cargo-joggers', 0)}
              alt="Black Cargo Joggers"
              sizes="(max-width:740px) 100vw, 50vw"
              eager
            />,
          ]}
        />
        <article>
          <h2>Built for daily wear, lounge, and sleep.</h2>
          <p>
            HEGGEE brings together {pieces.length} considered essentials for men and women — from
            coordinated two-piece sets and crisp button-up shirts to textured waffle knits, cargo
            joggers, and silky satin nightwear.
          </p>
          <p>
            Crafted around minimal branding, approachable pricing, and inclusive sizing from S
            through 3XL.
          </p>
        </article>
      </div>

      <section className="about-section" id="story">
        <p className="about-pull">
          One understated wardrobe spanning your day out, commute, and quiet evenings in.
        </p>
        <div className="pillar-grid">
          {pillars.map(([num, title, copy, note]) => (
            <article key={num}>
              <span className="pillar-num">{num}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
              <p>{note}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="materials-dark" id="materials">
        <h2>Material studies</h2>
        <div className="cloth-notes">
          {fabrics.map(([name, id, copy, detail]) => (
            <article key={id}>
              <h3>{name}</h3>
              <p>{copy}</p>
              <div>
                <p>{detail}</p>
                <Link className="arrow" to={'/product/' + id}>
                  View {product(id)?.name} <Icon name="upRight" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section" id="policies">
        <h2>Service &amp; policies</h2>
        <div className="service-grid">
          {serviceDetails.map(([title, label, copy]) => (
            <article key={title}>
              <span className="service-label">{label}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="about-section" id="contact">
        <h2>Contact HEGGEE</h2>
        <p className="about-pull">
          <a href={`mailto:${STORE_INFO.email}`} className="underline">
            {STORE_INFO.email}
          </a>
        </p>
        <div className="contact-links">
          <a
            href={STORE_INFO.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="arrow"
          >
            WhatsApp support {STORE_INFO.phone} <Icon name="upRight" />
          </a>
          <a href={STORE_INFO.phoneHref} className="arrow">
            Call {STORE_INFO.phone} <Icon name="upRight" />
          </a>
          <Link to="/shop" className="arrow">
            Browse all {pieces.length} products <Icon name="upRight" />
          </Link>
        </div>
      </section>
    </div>
  )
}
