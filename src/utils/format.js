import { productImageMap } from '../data/product-image-map.js'

export const STORE_NAME = 'Jamal Elektronik Store'
export const STORE_TAGLINE = 'Elektronik Berkualitas, Harga Bersahabat'
export const STORE_EMAIL = 'cs@jamalelektronikstore.id'
export const STORE_PHONE = '+62 812-3456-7890'
export const STORE_ADDRESS = 'Jl. Merdeka No. 45, Bandung, Jawa Barat 40111'
export const FREE_SHIPPING_THRESHOLD = 250000
export const SHIPPING_COSTS = { regular: 15000, express: 30000, sameday: 50000 }
export const STORAGE_PREFIX = 'jamal_electronic_store_'

export function formatRupiah(value) {
  const n = Math.round(Number(value) || 0)
  return 'Rp' + n.toLocaleString('id-ID')
}

export function formatNumber(value) {
  return (Number(value) || 0).toLocaleString('id-ID')
}

export function formatDate(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatDateTime(value) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function discountPercent(product) {
  const original = Number(product.originalPrice) || 0
  const price = Number(product.price) || 0
  if (original <= price || original <= 0) return 0
  return Math.round(((original - price) / original) * 100)
}

export function discountAmount(product) {
  const original = Number(product.originalPrice) || 0
  const price = Number(product.price) || 0
  return original > price ? original - price : 0
}

export function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key)
    if (!raw) return fallback
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function saveLocal(key, value) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value))
  } catch {
    return false
  }
  return true
}

export function removeLocal(key) {
  try {
    localStorage.removeItem(STORAGE_PREFIX + key)
  } catch {
    return false
  }
  return true
}

export function initials(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || '?'
}

export function productImage(product) {
  const cat = product?.category || product?.imageCategory || 'smartphone'
  const seededCategoryImage = '/products/' + cat + '.jpg'
  const customImage = product?.image && product.image !== seededCategoryImage ? product.image : ''
  if (customImage) return customImage
  if (product?.id && productImageMap[product.id]) return productImageMap[product.id]
  if (product?.image) return product.image
  return seededCategoryImage
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Compute total units sold for a product from explicit product sold fields
 * (or a deterministic baseline derived from its reviews) plus non-cancelled orders.
 */
export function productSoldCount(product, ordersList = []) {
  if (!product) return 0
  const explicit = product.sold ?? product.soldCount ?? product.terjual
  let base = explicit != null && explicit !== '' ? Math.max(0, Number(explicit) || 0) : 0
  if (explicit == null && (Number(product.reviews) || 0) > 0) {
    const idHash = String(product.id || '')
      .split('')
      .reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 500, 0)
    base = Math.round((Number(product.reviews) || 0) * 7 + idHash)
  }
  let fromOrders = 0
  for (const order of ordersList) {
    if (!order || order.status === 'Dibatalkan') continue
    for (const item of order.items || []) {
      if (item.productId === product.id) {
        fromOrders += Math.max(0, Number(item.qty) || 0)
      }
    }
  }
  return base + fromOrders
}

/**
 * Format sold unit count into concise marketplace text (e.g. "2rb+ terjual").
 */
export function formatSold(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0))
  if (n >= 1000) return `${Math.floor(n / 1000)}rb+ terjual`
  return `${n} terjual`
}
