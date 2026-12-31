<script setup>
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ProductArt from './ProductArt.vue'
import RatingStars from './RatingStars.vue'
import { formatRupiah, discountPercent, discountAmount, productImage, productSoldCount, formatSold } from '../utils/format'
import { addToCart } from '../store/cart'
import { auth } from '../store/auth'
import { orders } from '../store/orders'
import { toast } from '../store/toasts'
import { isWishlisted, toggleWishlist } from '../store/wishlist'

const props = defineProps({ product: { type: Object, required: true }, delay: { type: Number, default: 0 } })
const router = useRouter()

const p = computed(() => props.product)
const discount = computed(() => discountPercent(p.value))
const savings = computed(() => discountAmount(p.value))
const outOfStock = computed(() => {
  if ((Number(p.value.stock) || 0) > 0) return false
  const hasOptionStock = (list) =>
    Array.isArray(list) && list.some((c) => typeof c === 'object' && Math.max(0, Number(c?.stock ?? c?.stok ?? c?.quantity) || 0) > 0)
  return !hasOptionStock(p.value.colors) && !hasOptionStock(p.value.variants)
})
const wishlisted = computed(() => isWishlisted(p.value.id))
const colorVariants = computed(() => (Array.isArray(p.value.colors) ? p.value.colors.map(colorVariantName).filter(Boolean) : []))
const hasColorVariants = computed(() => colorVariants.value.length > 0)
const productVariants = computed(() => (Array.isArray(p.value.variants) ? p.value.variants.map(variantName).filter(Boolean) : []))
const hasVariants = computed(() => productVariants.value.length > 0)
const soldLabel = computed(() => formatSold(productSoldCount(p.value, orders.list)))

function colorVariantName(c) {
  if (typeof c === 'string') return c
  return String(c?.name || c?.label || c?.value || c?.title || c?.color || '').trim()
}

function variantName(v) {
  if (typeof v === 'string') return v
  return String(v?.name || v?.label || v?.value || v?.title || '').trim()
}

function pickDefaultEntry(list, fallbackStock) {
  if (!Array.isArray(list) || !list.length) return null
  return (
    list.find((item) => {
      if (typeof item === 'string') return fallbackStock > 0
      const s = item?.stock ?? item?.stok ?? item?.quantity
      return s == null ? fallbackStock > 0 : Number(s) > 0
    }) || list[0]
  )
}

function defaultPurchaseOptions(product) {
  const fallbackStock = Number(product?.stock) || 0
  const colorEntry = pickDefaultEntry(product?.colors, fallbackStock)
  const variantEntry = pickDefaultEntry(product?.variants, fallbackStock)
  const color = colorEntry ? colorVariantName(colorEntry) : ''
  const variant = variantEntry ? variantName(variantEntry) : ''
  const price =
    (typeof variantEntry === 'object' && variantEntry?.price != null ? Number(variantEntry.price) : null) ??
    (typeof colorEntry === 'object' && colorEntry?.price != null ? Number(colorEntry.price) : null) ??
    Number(product?.price) ??
    0
  const originalPrice =
    (typeof variantEntry === 'object' && variantEntry?.originalPrice != null ? Number(variantEntry.originalPrice) : null) ??
    (typeof colorEntry === 'object' && colorEntry?.originalPrice != null ? Number(colorEntry.originalPrice) : null) ??
    (product?.originalPrice != null ? Number(product.originalPrice) : price)
  const image =
    (typeof variantEntry === 'object' && (variantEntry?.image || variantEntry?.imageUrl)) ||
    (typeof colorEntry === 'object' && (colorEntry?.image || colorEntry?.imageUrl)) ||
    productImage(product)
  const sku =
    (typeof variantEntry === 'object' && variantEntry?.sku) ||
    (typeof colorEntry === 'object' && colorEntry?.sku) ||
    product?.sku ||
    product?.id ||
    ''
  return { color, variant, price, originalPrice, image, sku }
}

function goToDetail() {
  router.push({ name: 'product-detail', params: { id: p.value.id } })
}

function handleAddToCart() {
  if (outOfStock.value) {
    toast.error('Stok habis untuk produk ini.')
    return
  }
  if (!auth.loggedIn) {
    toast.info('Silakan login sebagai User untuk menambahkan ke keranjang.')
    router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
    return
  }
  addToCart(p.value, 1, defaultPurchaseOptions(p.value))
  toast.success(`${p.value.name} masuk ke keranjang.`)
}

function handleWishlist() {
  const added = toggleWishlist(p.value)
  toast.success(added ? 'Ditambahkan ke wishlist.' : 'Dihapus dari wishlist.')
}
</script>

<template>
  <article
    class="product-card"
    :style="{ transitionDelay: delay + 'ms', cursor: 'pointer' }"
    @click="goToDetail"
  >
    <div class="p-media">
      <div class="p-image-link" :aria-label="'Lihat detail ' + p.name" title="Lihat detail produk">
        <ProductArt class="art" :category="p.category" :image="productImage(p)" :alt="p.name" />
      </div>
      <div class="p-flags">
        <span v-if="discount > 0" class="discount-pill">-{{ discount }}%</span>
        <span v-if="p.badge" class="badge badge-accent">{{ p.badge }}</span>
        <span v-if="p.isNew" class="badge badge-primary">Baru</span>
        <span v-if="outOfStock" class="badge badge-danger">Stok Habis</span>
      </div>
      <button class="btn-icon p-wish" :class="{ active: wishlisted }" aria-label="Wishlist" @click.stop="handleWishlist">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path
            d="M12 21s-7.5-4.6-9.5-9A5.2 5.2 0 0 1 12 5.6 5.2 5.2 0 0 1 21.5 12c-2 4.4-9.5 9-9.5 9z"
            :fill="wishlisted ? 'currentColor' : 'none'"
          />
        </svg>
      </button>
    </div>

    <div class="p-body">
      <span class="p-brand">{{ p.brand }}</span>
      <h3 class="p-name">
        <RouterLink :to="{ name: 'product-detail', params: { id: p.id } }" @click.stop>{{ p.name }}</RouterLink>
      </h3>

      <div class="p-meta">
        <RatingStars :rating="p.rating" />
        <span>({{ p.reviews || 0 }})</span>
        <span>·</span>
        <span class="p-sold">{{ soldLabel }}</span>
      </div>

      <div v-if="p.tagline" class="small muted" style="min-height: 2.6em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">
        {{ p.tagline }}
      </div>

      <div v-if="hasColorVariants" class="small muted" style="margin-top: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap" :title="colorVariants.join(', ')">
        Warna: {{ colorVariants.join(', ') }}
      </div>

      <div v-if="hasVariants" class="small muted" style="margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap" :title="productVariants.join(', ')">
        Varian: {{ productVariants.join(', ') }}
      </div>

      <div class="p-price-row">
        <div class="flex gap-sm flex-wrap" style="align-items: baseline">
          <span class="price">{{ formatRupiah(p.price) }}</span>
          <span v-if="p.originalPrice && p.originalPrice > p.price" class="price-old">{{ formatRupiah(p.originalPrice) }}</span>
        </div>
        <span v-if="savings > 0" class="price-save">Hemat {{ formatRupiah(savings) }}</span>
        <span class="small muted">Stok {{ p.stock }}</span>
      </div>

      <div class="p-actions">
        <button class="btn btn-primary" :disabled="outOfStock" :aria-label="outOfStock ? 'Stok Habis' : 'Tambah ke keranjang'" @click.stop="handleAddToCart">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none" />
            <circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none" />
            <path d="M3 4h2l2.4 11h10.2L19 8H6" />
          </svg>
          {{ outOfStock ? 'Stok Habis' : 'Keranjang' }}
        </button>
        <RouterLink class="btn" :to="{ name: 'product-detail', params: { id: p.id } }" @click.stop>Detail</RouterLink>
      </div>
    </div>
  </article>
</template>
