import { reactive, watch } from 'vue'
import { products as seedProducts, categories } from '../data/products'
import { promos as seedPromos } from '../data/promos'
import { loadLocal, saveLocal } from '../utils/format'

const SEED_OPTIONS_VERSION = 2

const initialProducts = seedProducts.map((p) => ({ ...p, specs: [...(p.specs || [])], colors: [...(p.colors || [])], variants: [...(p.variants || [])] }))

const savedProducts = loadLocal('products', null)
const savedPromos = loadLocal('promos', null)
const needsSeedOptions = (Number(loadLocal('catalogSeedVersion', 0)) || 0) < SEED_OPTIONS_VERSION

function restoreProducts(saved) {
  const merged = new Map()
  const seededIds = new Set(initialProducts.map((p) => p.id))
  if (Array.isArray(saved)) {
    for (const p of saved) {
      if (!p?.id) continue
      if (seededIds.has(p.id) || !/^p\d+$/i.test(p.id)) merged.set(p.id, p)
    }
  }
  for (const p of initialProducts) {
    const existing = merged.get(p.id)
    if (!existing) {
      merged.set(p.id, p)
      continue
    }
    const placeholderImage =
      !existing.image ||
      existing.image === `/products/${p.category}.jpg` ||
      existing.image === `/products/${existing.category || p.category}.jpg`
    const item = { ...p, ...existing, image: placeholderImage ? p.image : existing.image }
    if (needsSeedOptions) {
      item.colors = Array.isArray(existing.colors) && existing.colors.length ? existing.colors : p.colors
      item.variants = Array.isArray(existing.variants) && existing.variants.length ? existing.variants : p.variants
    }
    merged.set(p.id, item)
  }
  return [...merged.values()]
}

export const catalog = reactive({
  products: restoreProducts(savedProducts),
  promos: Array.isArray(savedPromos) && savedPromos.length ? savedPromos : seedPromos.map((p) => ({ ...p })),
})

if (needsSeedOptions) {
  saveLocal('products', catalog.products)
  saveLocal('catalogSeedVersion', SEED_OPTIONS_VERSION)
}

export { categories }

watch(() => catalog.products, (val) => saveLocal('products', val), { deep: true })
watch(() => catalog.promos, (val) => saveLocal('promos', val), { deep: true })

export function findProduct(id) {
  return catalog.products.find((p) => p.id === id) || null
}

export function findPromoByCode(code) {
  const c = String(code || '').trim().toUpperCase()
  return catalog.promos.find((p) => (p.code || '').toUpperCase() === c) || null
}

export function categoryName(key) {
  const c = categories.find((c) => c.key === key)
  return c ? c.name : key
}

let seq = 1

export function addProduct(partial) {
  const id = 'custom-' + Date.now().toString(36) + '-' + seq++
  const product = {
    id,
    name: '',
    brand: 'Jamal',
    category: 'smartphone',
    price: 0,
    originalPrice: null,
    rating: 4.5,
    reviews: 0,
    stock: 0,
    badge: '',
    tagline: '',
    description: '',
    image: '',
    specs: [],
    colors: [],
    variants: [],
    isNew: true,
    featured: false,
    flashSale: false,
    ...partial,
    id,
  }
  catalog.products.unshift(product)
  return product
}

export function updateProduct(id, patch) {
  const p = findProduct(id)
  if (!p) return null
  Object.assign(p, patch)
  return p
}

export function deleteProduct(id) {
  const i = catalog.products.findIndex((p) => p.id === id)
  if (i >= 0) catalog.products.splice(i, 1)
}

export function adjustStock(id, delta) {
  const p = findProduct(id)
  if (!p) return
  p.stock = Math.max(0, (Number(p.stock) || 0) + delta)
}

export function addPromo(partial) {
  const promo = { id: 'promo-' + Date.now().toString(36), active: true, type: 'voucher', tag: 'Promo', ...partial }
  catalog.promos.unshift(promo)
  return promo
}

export function deletePromo(id) {
  const i = catalog.promos.findIndex((p) => p.id === id)
  if (i >= 0) catalog.promos.splice(i, 1)
}

export function resetCatalog() {
  catalog.products.splice(0, catalog.products.length, ...initialProducts)
  catalog.promos.splice(0, catalog.promos.length, ...seedPromos.map((p) => ({ ...p })))
}
