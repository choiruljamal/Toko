import { reactive, computed } from 'vue'
import { loadLocal, saveLocal } from '../utils/format'
import { products as seedProducts } from '../data/products'

const saved = loadLocal('wishlist', [])
const seededProductIds = new Set(seedProducts.map((p) => p.id))

function restoreWishlist(items) {
  if (!Array.isArray(items)) return []
  return items.filter((id) => seededProductIds.has(id) || !/^p\d+$/i.test(id))
}

export const wishlist = reactive({
  ids: restoreWishlist(saved),
})

function persist() {
  saveLocal('wishlist', wishlist.ids)
}

export const wishlistCount = computed(() => wishlist.ids.length)

export function isWishlisted(productId) {
  return wishlist.ids.includes(productId)
}

export function toggleWishlist(product) {
  const id = typeof product === 'string' ? product : product.id
  const i = wishlist.ids.indexOf(id)
  if (i >= 0) {
    wishlist.ids.splice(i, 1)
    persist()
    return false
  }
  wishlist.ids.push(id)
  persist()
  return true
}

export function removeWishlist(productId) {
  const i = wishlist.ids.indexOf(productId)
  if (i >= 0) wishlist.ids.splice(i, 1)
  persist()
}

export function clearWishlist() {
  wishlist.ids.splice(0, wishlist.ids.length)
  persist()
}
