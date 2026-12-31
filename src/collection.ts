import { rawCatalog, type ProductVariant, type RawProduct } from './heggee-data'

export type Product = RawProduct
export type { ProductVariant }

export const pieces: Product[] = rawCatalog

export const shopifyImg = (url: string, width = 900) => {
  if (!url) return ''
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}width=${width}`
}

export const outfits: string[][] = [
  ['sky-blue-white-co-ord-set', 'sky-shirt', 'sky-blue-joggers', 'ivory-white-shirt'],
  ['dark-olive-co-ord-set', 'olive-green-shirt', 'dark-olive-joggers', 'cream-minimal-co-ord-set'],
  ['black-minimal-co-ord-set', 'onyx-black-shirt', 'onyx-black-jogger', 'men-s-black-panelled-track-joggers'],
  ['brown-waffle-knit-full-sleeve-t-shirt', 'black-waffle-knit-full-sleeve-t-shirt', 'white-waffle-knit-full-sleeve-t-shirt', 'rust-orange-casual-polo-t-shirt'],
  ['midnight-comfort-lounge-set', 'black-satin-night-suit-set-shirt-shorts', 'satin-silk-plum-night-suit', 'meraki-burgundy-satin-cotton-silk'],
  ['emerald-lace-night-set', 'sheer-lace-shirt-shorts-set', 'fuchsia-pink-lace-detail-night-suit-set', 'satin-stripe-night-suit-set'],
  ['navy-blue-cargo-joggers', 'black-cargo-joggers', 'women-s-white-cargo-joggers', 'women-s-camel-beige-cargo-joggers'],
  ['mint-green-oversized-logo-tee', 'black-oversized-logo-tee', 'navy-blue-oversized-logo-tee', 'peach-core-t-shirt'],
]

export const selectPieces = (ids: string[]) =>
  ids.map((id) => product(id)).filter((p): p is Product => Boolean(p))

export const product = (id?: string) => pieces.find((p) => p.id === id)

export const money = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')

export const discountPercent = (p: Product) =>
  p.compareAt && p.compareAt > p.price
    ? Math.round(((p.compareAt - p.price) / p.compareAt) * 100)
    : 0

export const FREE_SHIPPING_THRESHOLD = 1999
export const FLAT_SHIPPING_FEE = 99
export const POLO_BUNDLE_PAIR_PRICE = 1999

export const STORE_INFO = {
  brand: 'HEGGEE',
  email: 'theheggee@gmail.com',
  phone: '+91 77196 60650',
  phoneHref: 'tel:+917719660650',
  whatsappHref:
    'https://wa.me/917719660650?text=' +
    encodeURIComponent('Hi HEGGEE, I have a question about sizing and an order.'),
  site: 'https://heggee.com',
}

export const whatsappProductHref = (p: Product, size?: string, color?: string) => {
  const details = [p.name, color || p.color, size ? `Size ${size}` : '']
    .filter(Boolean)
    .join(' · ')
  return (
    'https://wa.me/917719660650?text=' +
    encodeURIComponent(`Hi HEGGEE, I'd like help with ${details} (${money(p.price)}).`)
  )
}

export const whatsappOrderHref = (
  lines: { p: Product; size: string; color: string; qty: number }[],
  pricing: ReturnType<typeof calculatePricing>,
) => {
  const itemsText = lines
    .map(
      (l) =>
        `• ${l.p.name} (${l.color}, ${l.size}) × ${l.qty} — ${money(l.qty * l.p.price)}`,
    )
    .join('\n')
  const extras = [
    pricing.bundleDiscount > 0 ? `Polo Bundle: −${money(pricing.bundleDiscount)}` : '',
    `Shipping: ${pricing.shipping === 0 ? 'FREE' : money(pricing.shipping)}`,
    `Total: ${money(pricing.grandTotal)} INR`,
  ]
    .filter(Boolean)
    .join('\n')
  return (
    'https://wa.me/917719660650?text=' +
    encodeURIComponent(`Hi HEGGEE, I'd like help completing this order:\n\n${itemsText}\n\n${extras}`)
  )
}

export const whatsappRestockHref = (p: Product, size: string, color?: string) =>
  'https://wa.me/917719660650?text=' +
  encodeURIComponent(
    `Hi HEGGEE, please notify me when ${p.name} (${color || p.color}, Size ${size}) is back in stock.`,
  )

export const DEFAULT_OG_IMAGE = shopifyImg(
  product('black-minimal-co-ord-set')?.images[0] || pieces[0].images[0],
  1200,
)

export function findVariant(p: Product, size: string, color?: string): ProductVariant | undefined {
  const targetColor = (color || p.color).toLowerCase()
  const exact = p.variants.find(
    (v) => v.size === size && v.color.toLowerCase() === targetColor,
  )
  if (exact) return exact
  return p.variants.find((v) => v.size === size)
}

export function isSizeAvailable(p: Product, size: string, color?: string): boolean {
  const v = findVariant(p, size, color)
  return v ? v.available : true
}

export function isPoloBundleEligible(p: Product): boolean {
  return p.collections.includes('polos')
}

export function calculatePricing(lines: { p: Product; qty: number }[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.p.price, 0)
  // Signature Polo multi-buy offer: any 2 polos for ₹1,999
  const poloPrices: number[] = []
  for (const line of lines) {
    if (isPoloBundleEligible(line.p)) {
      for (let i = 0; i < line.qty; i++) poloPrices.push(line.p.price)
    }
  }
  const poloCount = poloPrices.length
  const bundlePairs = Math.floor(poloCount / 2)
  const bundleDiscount =
    bundlePairs > 0
      ? Math.max(
          0,
          poloPrices
            .sort((a, b) => b - a)
            .slice(0, bundlePairs * 2)
            .reduce((s, p) => s + p, 0) -
            bundlePairs * POLO_BUNDLE_PAIR_PRICE,
        )
      : 0

  const discountedSubtotal = Math.max(0, subtotal - bundleDiscount)
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - discountedSubtotal)
  const shipping = lines.length === 0 ? 0 : remainingForFreeShipping === 0 ? 0 : FLAT_SHIPPING_FEE
  const grandTotal = discountedSubtotal + shipping

  return {
    subtotal,
    poloCount,
    bundlePairs,
    bundleDiscount,
    discountedSubtotal,
    remainingForFreeShipping,
    shipping,
    grandTotal,
  }
}

export type CollectionMeta = {
  slug: string
  label: string
  description: string
  parent?: string
}

export const collectionCatalog: CollectionMeta[] = [
  { slug: 'all', label: 'Shop all', description: 'All 66 everyday essentials across men’s and women’s wardrobes.' },
  { slug: 'best-sellers', label: 'Best Sellers', description: 'Most-loved co-ord sets, satin pajamas, and chiffon lace nightwear.' },
  { slug: 'men', label: 'Men', description: 'Co-ord sets, short-sleeve shirts, signature polos, waffle knit full sleeves, graphic tees, and relaxed joggers.' },
  { slug: 'women', label: 'Women', description: 'Satin & chiffon lace nightwear, relaxed stripe pajama sets, cargo joggers, oversized logo tees, and V-necks.' },
  { slug: 'co-ords', label: 'Co-Ords', description: 'Matching short-sleeve shirt and bottom two-piece sets — uniformly priced at ₹1,999.' },
  { slug: 'night-suits', label: 'Night Suits', description: 'Lustrous satin PJ sets, semi-sheer chiffon lace sets, and relaxed stripe sleepwear.' },
  { slug: 'shirts', label: 'Shirts', description: 'Minimal button-up short-sleeve shirts in six core shades at ₹1,190.' },
  { slug: 'joggers', label: 'Joggers', description: 'Everyday relaxed joggers, panelled track pants, and wide-leg utility cargo joggers.' },
  { slug: 't-shirts', label: 'T-Shirts', description: 'Signature polos, textured waffle knit full sleeves, graphic tees, oversized logo tees, and V-necks.' },
  { slug: 'satin', label: 'Satin', description: 'Glossy satin nightwear and PJ sets in Noir, Midnight Navy, Plum, Burgundy, and Olive.', parent: 'night-suits' },
  { slug: 'chiffon', label: 'Chiffon', description: 'Lightweight sheer chiffon lace shirt-and-shorts sets in Emerald Teal, Wine, and Fuchsia.', parent: 'night-suits' },
  { slug: 'stripe', label: 'Stripe', description: 'Relaxed striped night suit sets in Mocha, Sage Blue, and Lavender.', parent: 'night-suits' },
  { slug: 'mens-joggers', label: 'Men’s Joggers', description: 'Relaxed everyday drawstring joggers, track joggers, and white cargo joggers.', parent: 'joggers' },
  { slug: 'womens-joggers', label: 'Women’s Joggers', description: 'Wide-leg cargo joggers, utility sweatpants, and straight-fit lounge pants.', parent: 'joggers' },
  { slug: 'polos', label: 'Polos', description: 'Signature minimal polo t-shirts in Rust Orange, Beige, and Beluga Grey — 2 for ₹1,999.', parent: 't-shirts' },
  { slug: 'full-sleeve-tees', label: 'Full Sleeve Tees', description: 'Textured waffle knit full-sleeve crewneck tees in Black, Brown, and White.', parent: 't-shirts' },
  { slug: 'graphic-tees', label: 'Graphic Tees', description: 'Statement 3D puff print and minimal graphic tees.', parent: 't-shirts' },
  { slug: 'oversized-logo-tees', label: 'Oversized Logo Tees', description: 'Relaxed oversized tees featuring the HEGGEE chest logo.', parent: 't-shirts' },
  { slug: 'v-neck-tees', label: 'V-Neck Tees', description: 'Clean everyday V-neck essentials with subtle chest logo.', parent: 't-shirts' },
]

export const menSubFilters = [
  { slug: 'co-ords', label: 'Co-Ords' },
  { slug: 'shirts', label: 'Shirts' },
  { slug: 'mens-joggers', label: 'Joggers' },
  { slug: 'polos', label: 'Polos' },
  { slug: 'full-sleeve-tees', label: 'Waffle Tees' },
  { slug: 'graphic-tees', label: 'Graphic Tees' },
]

export const womenSubFilters = [
  { slug: 'night-suits', label: 'Night Suits' },
  { slug: 'satin', label: 'Satin' },
  { slug: 'chiffon', label: 'Chiffon' },
  { slug: 'stripe', label: 'Stripe' },
  { slug: 'womens-joggers', label: 'Cargo & Joggers' },
  { slug: 'oversized-logo-tees', label: 'Oversized Tees' },
  { slug: 'v-neck-tees', label: 'V-Necks' },
]

export const categories = [
  'Shop all',
  'Men',
  'Women',
  'Co-Ords',
  'Night Suits',
  'Shirts',
  'Joggers',
  'T-Shirts',
]

export const categorySlug = (category: string) =>
  category === 'Shop all' ? '' : category.toLowerCase().replaceAll(/\s+/g, '-')

export const categoryPath = (category: string) => {
  const slug = categorySlug(category)
  return slug ? '/shop/' + slug : '/shop'
}

export function getCollectionMeta(slug?: string): CollectionMeta | undefined {
  if (!slug) return collectionCatalog[0]
  return collectionCatalog.find((c) => c.slug === slug)
}

export function filterByCollection(slug?: string, sub?: string | null): Product[] {
  let list: Product[]
  if (!slug || slug === 'all') list = [...pieces]
  else if (slug === 'men') list = pieces.filter((p) => p.line === 'Men')
  else if (slug === 'women') list = pieces.filter((p) => p.line === 'Women')
  else if (slug === 'joggers') list = pieces.filter((p) => p.category === 'Joggers')
  else list = pieces.filter((p) => p.collections.includes(slug))

  if (sub) {
    list = list.filter((p) => p.collections.includes(sub))
  }
  return list
}

export function subCollectionsFor(slug?: string): CollectionMeta[] {
  if (!slug) return []
  return collectionCatalog.filter((c) => c.parent === slug)
}

export function relatedPieces(p: Product, limit = 4): Product[] {
  const outfit = outfits.find((ids) => ids.includes(p.id))
  const mates = outfit ? selectPieces(outfit.filter((id) => id !== p.id)) : []
  if (mates.length >= limit) return mates.slice(0, limit)
  const seen = new Set([p.id, ...mates.map((m) => m.id)])
  const extra = pieces.filter((x) => !seen.has(x.id) && x.category === p.category)
  return [...mates, ...extra].slice(0, limit)
}

export function searchPieces(query: string) {
  const clean = query.toLowerCase().replaceAll(/['’]s\b/g, '').trim()
  if (!clean) return pieces
  const terms = clean.split(/\s+/)
  return pieces.filter((p) => {
    const words = [p.name, p.line, p.line + 's', p.category, p.color, p.tags, p.description]
      .join(' ')
      .toLowerCase()
      .split(/[^a-z0-9-]+/)
    return terms.every((term) => words.some((word) => word.includes(term)))
  })
}
