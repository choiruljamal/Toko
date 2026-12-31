import { reactive, computed } from 'vue'
import { loadLocal, saveLocal, SHIPPING_COSTS, FREE_SHIPPING_THRESHOLD } from '../utils/format'
import { findPromoByCode } from './catalog'
import { auth } from './auth'
import { products as seedProducts } from '../data/products'

const saved = loadLocal('cart', null)
const seededProductIds = new Set(seedProducts.map((p) => p.id))

function restoreCartItems(items) {
  if (!Array.isArray(items)) return []
  return items.filter((item) => {
    if (!item?.productId) return false
    if (seededProductIds.has(item.productId)) return true
    return !/^p\d+$/i.test(item.productId)
  })
}

export const cart = reactive({
  items: restoreCartItems(saved?.items),
  vouchers: Array.isArray(saved?.vouchers) ? saved.vouchers : [],
  shippingMethod: saved?.shippingMethod || 'regular',
})

function persist() {
  saveLocal('cart', { items: cart.items, vouchers: cart.vouchers, shippingMethod: cart.shippingMethod })
}

function buildVariantKey(options = {}) {
  if (options.variantKey) return String(options.variantKey)
  const color = options.color || options.warna || ''
  const size = options.size || options.ukuran || ''
  const variant = options.variant || options.option || options.name || ''
  const extras = options.options || options.variants || {}
  const extraEntries = extras && typeof extras === 'object' && !Array.isArray(extras)
    ? Object.entries(extras).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}:${value}`)
    : []
  return [color && `warna:${color}`, size && `ukuran:${size}`, variant && `varian:${variant}`, ...extraEntries].filter(Boolean).join('|')
}

function buildVariantLabel(options = {}) {
  if (options.variantLabel || options.label) return String(options.variantLabel || options.label)
  return [
    options.color ? `Warna: ${options.color}` : '',
    options.size ? `Ukuran: ${options.size}` : '',
    options.variant ? `Varian: ${options.variant}` : '',
  ].filter(Boolean).join(' · ')
}

export function cartItemKey(item = {}) {
  return String(item.productId || '') + '::' + String(item.variantKey || '')
}

function cartItemMatch(item, key) {
  return cartItemKey(item) === key || (!item.variantKey && item.productId === key)
}

export function addToCart(product, qty = 1, options = {}) {
  const n = Math.max(1, Number(qty) || 1)
  const variantKey = buildVariantKey(options)
  const price = Number(options.price ?? product.price) || 0
  const originalPrice = Number(options.originalPrice ?? product.originalPrice ?? price) || price
  const existing = cart.items.find((i) => i.productId === product.id && (i.variantKey || '') === variantKey)
  if (existing) {
    existing.qty += n
  } else {
    cart.items.push({
      productId: product.id,
      name: product.name,
      brand: product.brand || '',
      category: product.category || '',
      price,
      originalPrice,
      imageCategory: product.category || 'smartphone',
      image: options.image || product.image || '',
      qty: n,
      variantKey,
      variantLabel: buildVariantLabel(options),
      color: options.color || '',
      size: options.size || '',
      variant: options.variant || '',
      sku: options.sku || product.sku || '',
    })
  }
  persist()
}

export function buyNow(product, qty = 1, options = {}) {
  addToCart(product, qty, options)
}

export function removeFromCart(key) {
  const i = cart.items.findIndex((item) => cartItemMatch(item, key))
  if (i >= 0) cart.items.splice(i, 1)
  persist()
}

export function updateQty(key, qty) {
  const item = cart.items.find((item) => cartItemMatch(item, key))
  if (!item) return
  const n = Math.max(1, Math.floor(Number(qty) || 1))
  item.qty = n
  persist()
}

export function clearCart() {
  cart.items.splice(0, cart.items.length)
  persist()
}

export function clearVouchers() {
  cart.vouchers.splice(0, cart.vouchers.length)
  persist()
}

export const cartCount = computed(() => cart.items.reduce((a, i) => a + (Number(i.qty) || 0), 0))

export const subtotal = computed(() => cart.items.reduce((a, i) => a + (Number(i.price) || 0) * (Number(i.qty) || 0), 0))

export const productSavings = computed(() =>
  cart.items.reduce((a, i) => {
    const original = Number(i.originalPrice) || Number(i.price) || 0
    const price = Number(i.price) || 0
    return a + (original > price ? (original - price) * (Number(i.qty) || 0) : 0)
  }, 0),
)

function voucherBlockedReason(promo, spend) {
  if (!promo) return 'Kode voucher tidak ditemukan.'
  if (promo.active === false) return 'Voucher tidak aktif.'
  if (!promo.code) return 'Promo ini tidak memakai kode voucher.'
  if (promo.discountType !== 'percent' && promo.discountType !== 'fixed' && promo.discountType !== 'shipping')
    return 'Promo ini tidak dapat diklaim sebagai voucher.'
  if (promo.expires && new Date(promo.expires).getTime() < Date.now() - 86400000) return 'Voucher sudah kedaluwarsa.'
  if (promo.memberOnly && !auth.loggedIn) return 'Voucher khusus member. Silakan login dulu.'
  const minSpend = Number(promo.minSpend) || 0
  if (spend < minSpend) return `Min. belanja ${minSpend.toLocaleString('id-ID')}. Kurang ${(minSpend - spend).toLocaleString('id-ID')}.`
  return null
}

export function applyVoucher(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase()
  if (!code) return { ok: false, msg: 'Masukkan kode voucher.' }
  if (cart.vouchers.some((v) => v.toUpperCase() === code)) return { ok: false, msg: 'Voucher sudah diterapkan.' }
  const promo = findPromoByCode(code)
  const blocked = voucherBlockedReason(promo, subtotal.value)
  if (blocked) return { ok: false, msg: blocked }
  cart.vouchers.splice(0, cart.vouchers.length, code)
  persist()
  return { ok: true, msg: `Voucher ${code} berhasil diterapkan.` }
}

export function removeVoucher(code) {
  const i = cart.vouchers.findIndex((v) => v.toUpperCase() === String(code).toUpperCase())
  if (i >= 0) cart.vouchers.splice(i, 1)
  persist()
}

export function claimVoucher(code) {
  return applyVoucher(code)
}

function activeVoucherPromos() {
  const promos = []
  for (const code of cart.vouchers) {
    const promo = findPromoByCode(code)
    if (!promo || promo.active === false) continue
    if (promo.expires && new Date(promo.expires).getTime() < Date.now() - 86400000) continue
    const minSpend = Number(promo.minSpend) || 0
    if (subtotal.value < minSpend) continue
    if (promo.memberOnly && !auth.loggedIn) continue
    promos.push(promo)
  }
  return promos
}

export const appliedPromos = computed(() => activeVoucherPromos())

const bundleDiscount = computed(() => {
  const inCart = (cat) => cart.items.some((i) => i.category === cat && i.qty > 0)
  const hasAudioBundle = inCart('headphones') && inCart('earbuds') && inCart('speaker')
  if (!hasAudioBundle) return 0
  let total = 0
  for (const cat of ['headphones', 'earbuds', 'speaker']) {
    const items = cart.items.filter((i) => i.category === cat)
    if (!items.length) continue
    const cheapest = Math.min(...items.map((i) => Number(i.price) || 0))
    total += cheapest
  }
  return Math.round(total * 0.08)
})

export const bundlePromoActive = computed(() => bundleDiscount.value > 0)

const voucherDiscount = computed(() => {
  let discount = 0
  for (const promo of activeVoucherPromos()) {
    if (promo.discountType === 'percent') {
      let d = (subtotal.value * (Number(promo.value) || 0)) / 100
      if (promo.maxDiscount) d = Math.min(d, Number(promo.maxDiscount))
      discount += d
    } else if (promo.discountType === 'fixed') {
      discount += Math.min(Number(promo.value) || 0, subtotal.value)
    }
  }
  return Math.round(Math.min(discount, subtotal.value))
})

const shippingVoucherActive = computed(() => activeVoucherPromos().some((p) => p.discountType === 'shipping'))

export const shippingMethods = [
  { key: 'regular', name: 'Reguler', desc: '2-5 hari kerja', cost: SHIPPING_COSTS.regular },
  { key: 'express', name: 'Express', desc: '1-2 hari kerja', cost: SHIPPING_COSTS.express },
  { key: 'sameday', name: 'Same Day', desc: 'Hari ini (area kota terpilih)', cost: SHIPPING_COSTS.sameday },
]

export const shippingInfo = computed(() => {
  const base = SHIPPING_COSTS[cart.shippingMethod] || SHIPPING_COSTS.regular
  const free = shippingVoucherActive.value || subtotal.value >= FREE_SHIPPING_THRESHOLD
  const cost = free ? 0 : base
  return { base, cost, free, remainingForFree: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal.value) }
})

export const cartTotals = computed(() => {
  const sub = subtotal.value
  const vDiscount = voucherDiscount.value
  const bDiscount = bundleDiscount.value
  const ship = shippingInfo.value.cost
  const shippingSaved = shippingInfo.value.base - shippingInfo.value.cost
  const grandTotal = Math.max(0, sub - vDiscount - bDiscount + ship)
  const savings = productSavings.value + vDiscount + bDiscount + shippingSaved
  return {
    subtotal: sub,
    productSavings: productSavings.value,
    voucherDiscount: vDiscount,
    bundleDiscount: bDiscount,
    shipping: ship,
    shippingSaved,
    shippingFree: shippingInfo.value.free,
    savings,
    grandTotal,
  }
})

export function snapshotTotals() {
  return { ...cartTotals.value }
}

export function setShippingMethod(key) {
  cart.shippingMethod = key
  persist()
}

if (cart.vouchers.length) persist()
