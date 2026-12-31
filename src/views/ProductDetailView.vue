<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import ProductArt from '../components/ProductArt.vue'
import ProductCard from '../components/ProductCard.vue'
import RatingStars from '../components/RatingStars.vue'
import Breadcrumb from '../components/Breadcrumb.vue'
import SectionHeader from '../components/SectionHeader.vue'
import CountdownTimer from '../components/CountdownTimer.vue'
import { catalog, findProduct, categoryName } from '../store/catalog'
import { addToCart } from '../store/cart'
import { auth } from '../store/auth'
import { orders } from '../store/orders'
import { toggleWishlist, isWishlisted } from '../store/wishlist'
import { toast } from '../store/toasts'
import { formatRupiah, formatDate, productImage, productSoldCount, formatSold } from '../utils/format'
import { reviewsFor } from '../data/products'
import { FREE_SHIPPING_THRESHOLD, SHIPPING_COSTS } from '../utils/format'

const route = useRoute()
const router = useRouter()

const product = computed(() => findProduct(route.params.id))

const qty = ref(1)
const galleryActive = ref(0)
const selectedColors = ref([])
const selectedVariant = ref('')
const reviewFilter = ref(0)

const productStock = computed(() => Math.max(0, Number(product.value?.stock) || 0))
const outOfStock = computed(() => !product.value || availableTotalStock.value <= 0)
const wishlisted = computed(() => (product.value ? isWishlisted(product.value.id) : false))
const baseImage = computed(() => (product.value ? productImage(product.value) : ''))
const productName = computed(() => product.value?.name || 'Produk')
const shopName = computed(() => product.value?.shopName || product.value?.seller || `${product.value?.brand || 'Jamal'} Store`)
const productSku = computed(() => product.value?.sku || product.value?.id || '-')
const rating = computed(() => Number(product.value?.rating) || 0)
const reviewCount = computed(() => Number(product.value?.reviews) || reviews.value.length)
const shipNote = computed(() => `Gratis ongkir min. ${formatRupiah(FREE_SHIPPING_THRESHOLD)} · Reguler ${formatRupiah(SHIPPING_COSTS.regular)} · Express ${formatRupiah(SHIPPING_COSTS.express)}`)
const shownPrice = computed(() => selectedVariantOption.value?.price ?? activeColorVariant.value?.price ?? numberOrNull(product.value?.price) ?? 0)
const basePrice = computed(() => numberOrNull(product.value?.price) ?? 0)
const shownOriginalPrice = computed(() => activeColorVariant.value?.originalPrice ?? numberOrNull(product.value?.originalPrice))
const shownDiscount = computed(() => discountFrom(shownPrice.value, shownOriginalPrice.value))
const shownSavings = computed(() => (shownOriginalPrice.value && shownOriginalPrice.value > shownPrice.value ? shownOriginalPrice.value - shownPrice.value : 0))
const hasColorVariants = computed(() => colorVariants.value.length > 0)
const selectedColorVariants = computed(() => selectedColors.value.map((name) => findColorVariant(name)).filter(Boolean))
const activeColorVariant = computed(() => selectedColorVariants.value[0] || null)
const selectionReady = computed(
  () => (!hasColorVariants.value || selectedColors.value.length > 0) && (!hasVariants.value || !!selectedVariant.value),
)
const selectedLineCount = computed(() => (hasColorVariants.value ? selectedColors.value.length : 1))
const selectedQtyTotal = computed(() => selectedLineCount.value * qty.value)
const purchasePreviewTotal = computed(() => {
  if (!hasColorVariants.value) return shownPrice.value * qty.value
  if (!selectedColors.value.length) return shownPrice.value * qty.value
  return selectedColors.value.reduce((sum, name) => sum + (selectedVariantOption.value?.price ?? findColorVariant(name)?.price ?? basePrice.value) * qty.value, 0)
})
const activeStock = computed(() => {
  if (!hasColorVariants.value && !hasVariants.value) return productStock.value
  const stocks = []
  if (hasColorVariants.value) {
    if (!selectedColorVariants.value.length) return availableTotalStock.value
    for (const v of selectedColorVariants.value) {
      if (v.stock != null) stocks.push(Math.max(0, Number(v.stock) || 0))
    }
    if (!stocks.length && !selectedVariantOption.value) return availableTotalStock.value
  }
  if (hasVariants.value) {
    if (!selectedVariantOption.value) return availableTotalStock.value
    if (selectedVariantOption.value.stock != null) stocks.push(Math.max(0, Number(selectedVariantOption.value.stock) || 0))
  }
  if (!stocks.length) return availableTotalStock.value
  return Math.max(0, Math.min(...stocks))
})
const maxQty = computed(() => Math.max(1, activeStock.value || availableTotalStock.value || 1))
const purchasable = computed(() => !outOfStock.value && selectionReady.value && activeStock.value > 0 && qty.value >= 1 && qty.value <= maxQty.value)
const productSoldLabel = computed(() => formatSold(productSoldCount(product.value, orders.list)))
const productWeight = computed(() => product.value?.weight || product.value?.berat || '')
const productDimensions = computed(() => product.value?.dimensions || product.value?.size || product.value?.ukuran || '')
const productMaterial = computed(() => product.value?.material || product.value?.bahan || '')
const productWarranty = computed(() => product.value?.warranty || product.value?.garansi || '')
const productOrigin = computed(() => product.value?.origin || product.value?.location || product.value?.asal || '')
const productCondition = computed(() => product.value?.condition || product.value?.kondisi || 'Baru')
const packageContents = computed(() => arrayValue(product.value?.packageContents || product.value?.includedItems || product.value?.includes || product.value?.isiPaket))
const productHighlights = computed(() => arrayValue(product.value?.highlights || product.value?.features || product.value?.keunggulan))
const productQuestions = computed(() => arrayValue(product.value?.questions || product.value?.faqs || product.value?.tanyaJawab))
const flashSaleTarget = computed(() => product.value?.flashSaleEndsAt || product.value?.flashSaleExpires || product.value?.promoExpires || product.value?.expires || '')
const freeShipping = computed(() => !!product.value?.freeShipping || shownPrice.value >= FREE_SHIPPING_THRESHOLD)

const colorVariants = computed(() => {
  const values = Array.isArray(product.value?.colors) ? product.value.colors : []
  return values.map((c) => normalizeColorVariant(c)).filter((c) => c.name)
})

const productVariants = computed(() => {
  const values = Array.isArray(product.value?.variants) ? product.value.variants : []
  const map = new Map()
  for (const raw of values) {
    const v = normalizeVariantOption(raw)
    if (v.name && !map.has(v.name)) map.set(v.name, v)
  }
  return [...map.values()]
})
const hasVariants = computed(() => productVariants.value.length > 0)
const selectedVariantOption = computed(() => productVariants.value.find((v) => v.name === selectedVariant.value) || null)

const availableTotalStock = computed(() => {
  if (!hasColorVariants.value) {
    if (!hasVariants.value) return productStock.value
    const knownStocks = productVariants.value.filter((v) => v.stock != null).map((v) => Math.max(0, Number(v.stock) || 0))
    if (!knownStocks.length) return productStock.value
    if (productVariants.value.every((v) => v.stock != null)) return knownStocks.reduce((sum, n) => sum + n, 0)
    return productStock.value || knownStocks.reduce((sum, n) => sum + n, 0)
  }
  const variants = colorVariants.value
  const knownStocks = variants.filter((v) => v.stock != null).map((v) => Math.max(0, Number(v.stock) || 0))
  if (!knownStocks.length) return productStock.value
  if (variants.every((v) => v.stock != null)) return knownStocks.reduce((sum, n) => sum + n, 0)
  return productStock.value || knownStocks.reduce((sum, n) => sum + n, 0)
})

const galleryImages = computed(() => {
  if (!product.value) return []
  const images = [
    baseImage.value,
    product.value.image,
    ...arrayValue(product.value.images),
    ...arrayValue(product.value.gallery),
    ...arrayValue(product.value.thumbnails),
    ...arrayValue(product.value.photos),
    ...colorVariants.value.map((c) => c.image),
  ]
  return [...new Set(images.filter(Boolean).map((src) => String(src)))]
})

const activeImage = computed(() => galleryImages.value[galleryActive.value] || baseImage.value || productImage(product.value || {}))
const galleryThumbs = computed(() => (galleryImages.value.length ? galleryImages.value : [activeImage.value]))

const reviews = computed(() => (product.value ? reviewsFor(product.value.id, 5) : []))
const filteredReviews = computed(() => {
  if (!reviewFilter.value) return reviews.value
  return reviews.value.filter((r) => Number(r.rating) === reviewFilter.value)
})

const ratingDistribution = computed(() => {
  const total = reviews.value.length || 1
  return [5, 4, 3, 2, 1].map((n) => ({
    n,
    count: reviews.value.filter((r) => Number(r.rating) === n).length,
    pct: Math.round((reviews.value.filter((r) => Number(r.rating) === n).length / total) * 100),
  }))
})

const related = computed(() => {
  if (!product.value) return []
  const same = catalog.products.filter((p) => p.id !== product.value.id && p.category === product.value.category)
  const filler = catalog.products.filter((p) => p.id !== product.value.id && p.category !== product.value.category && p.brand === product.value.brand)
  return [...same, ...filler].slice(0, 4)
})

const brandProducts = computed(() => {
  if (!product.value) return []
  return catalog.products.filter((p) => p.id !== product.value.id && p.brand === product.value.brand).slice(0, 4)
})

const applicablePromos = computed(() => catalog.promos.filter((p) => p.active !== false).slice(0, 3))

const breadcrumb = computed(() => {
  if (!product.value) return [{ label: 'Produk', to: '/products' }]
  return [
    { label: 'Produk', to: '/products' },
    { label: product.value.name },
  ]
})

const extraSpecs = computed(() => {
  const rows = []
  if (productCondition.value) rows.push({ label: 'Kondisi', value: productCondition.value })
  if (productSku.value) rows.push({ label: 'SKU / Kode Produk', value: productSku.value })
  if (productMaterial.value) rows.push({ label: 'Material', value: productMaterial.value })
  if (productWeight.value) rows.push({ label: 'Berat', value: productWeight.value })
  if (productDimensions.value) rows.push({ label: 'Dimensi', value: productDimensions.value })
  if (productWarranty.value) rows.push({ label: 'Garansi', value: productWarranty.value })
  if (productOrigin.value) rows.push({ label: 'Asal / Lokasi', value: productOrigin.value })
  if (hasColorVariants.value) rows.push({ label: 'Pilihan Warna', value: colorVariants.value.map((c) => c.name).join(', ') })
  if (hasVariants.value) rows.push({ label: 'Pilihan Varian', value: productVariants.value.map((v) => v.name).join(', ') })
  return rows
})

function arrayValue(value) {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) return value.split('\n').map((x) => x.trim()).filter(Boolean)
  return []
}

function numberOrNull(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function discountFrom(price, original) {
  if (!original || original <= price) return 0
  return Math.round(((original - price) / original) * 100)
}

function normalizeColorVariant(c) {
  if (typeof c === 'string') return { name: c, value: c, label: c, image: '', price: null, originalPrice: null, stock: null, sku: '', swatch: '' }
  const name = String(c?.name || c?.label || c?.value || c?.title || c?.color || '').trim()
  return {
    name,
    value: String(c?.value || name).trim(),
    label: String(c?.label || name).trim(),
    image: c?.image || c?.imageUrl || c?.img || c?.photo || c?.thumbnail || '',
    price: numberOrNull(c?.price ?? c?.salePrice ?? c?.harga),
    originalPrice: numberOrNull(c?.originalPrice ?? c?.priceBeforeDiscount ?? c?.hargaAsli),
    stock: numberOrNull(c?.stock ?? c?.stok ?? c?.quantity),
    sku: c?.sku || c?.code || c?.id || '',
    swatch: c?.swatch || c?.hex || c?.colorCode || c?.colorHex || '',
  }
}

function normalizeVariantOption(v) {
  if (typeof v === 'string') return { name: v, price: null, stock: null }
  return {
    name: String(v?.name || v?.label || v?.value || v?.title || '').trim(),
    price: numberOrNull(v?.price ?? v?.salePrice ?? v?.harga),
    stock: numberOrNull(v?.stock ?? v?.stok ?? v?.quantity),
  }
}

function findColorVariant(name) {
  return colorVariants.value.find((c) => c.name === name) || null
}

function swatchStyle(variant) {
  return variant.swatch ? { background: variant.swatch } : {}
}

function toggleColor(name) {
  const i = selectedColors.value.indexOf(name)
  if (i >= 0) selectedColors.value.splice(i, 1)
  else selectedColors.value.push(name)
  const variant = findColorVariant(name)
  if (variant?.image) {
    const imageIndex = galleryImages.value.indexOf(variant.image)
    if (imageIndex >= 0) galleryActive.value = imageIndex
  }
}

function toggleVariant(name) {
  selectedVariant.value = selectedVariant.value === name ? '' : name
}

function variantPayload(colorName = '') {
  if (!product.value) return {}
  const variant = colorName ? findColorVariant(colorName) : null
  const price = selectedVariantOption.value?.price ?? variant?.price ?? numberOrNull(product.value.price) ?? 0
  const originalPrice = variant?.originalPrice ?? numberOrNull(product.value.originalPrice) ?? price
  const variantName = selectedVariant.value || ''
  const variantLabel = [colorName ? `Warna: ${colorName}` : '', variantName ? `Varian: ${variantName}` : ''].filter(Boolean).join(' · ')
  const variantKey = [colorName ? `warna:${colorName}` : '', variantName ? `varian:${variantName}` : ''].filter(Boolean).join('|')
  return {
    color: colorName,
    variant: variantName,
    variantKey,
    variantLabel,
    label: variantLabel,
    image: variant?.image || productImage(product.value),
    price,
    originalPrice,
    sku: variant?.sku || productSku.value,
  }
}

function purchaseList() {
  if (!product.value) return []
  if (!hasColorVariants.value) return [variantPayload()]
  return selectedColors.value.map((name) => variantPayload(name))
}

function validatePurchase() {
  if (!product.value) return false
  if (outOfStock.value) {
    toast.error('Stok habis untuk produk ini.')
    return false
  }
  if (hasColorVariants.value && !selectedColors.value.length) {
    toast.error('Pilih minimal satu warna.')
    return false
  }
  if (hasVariants.value && !selectedVariant.value) {
    toast.error('Pilih salah satu varian.')
    return false
  }
  if (activeStock.value <= 0) {
    toast.error('Stok habis untuk pilihan ini.')
    return false
  }
  return true
}

function addSelectedToCart() {
  if (!validatePurchase()) return false
  const purchases = purchaseList()
  for (const purchase of purchases) addToCart(product.value, qty.value, purchase)
  return purchases.length || 1
}

function ensureCustomerLogin() {
  if (auth.loggedIn) return true
  toast.info('Silakan login sebagai User untuk menambahkan ke keranjang.')
  router.push({ name: 'login', query: { redirect: route.fullPath } })
  return false
}

function handleAdd() {
  if (!product.value || !ensureCustomerLogin()) return
  const added = addSelectedToCart()
  if (!added) return
  const variantKind = [hasColorVariants.value ? 'warna' : '', hasVariants.value ? 'varian' : ''].filter(Boolean).join(' & ')
  toast.success(`${productName.value} (${qty.value}${variantKind ? ' per ' + variantKind : ''} · ${selectedLineCount.value} pilihan) ditambahkan ke keranjang.`)
}

function handleBuy() {
  if (!product.value || !ensureCustomerLogin()) return
  if (!addSelectedToCart()) return
  router.push('/checkout')
}

function handleWishlist() {
  if (!product.value) return
  const added = toggleWishlist(product.value)
  toast.success(added ? 'Ditambahkan ke wishlist.' : 'Dihapus dari wishlist.')
}

function incQty() {
  if (qty.value < maxQty.value) qty.value++
}

function decQty() { if (qty.value > 1) qty.value-- }

function share() {
  if (navigator.clipboard) navigator.clipboard.writeText(window.location.href)
  toast.success('Link produk disalin.')
}

function resetProductState() {
  qty.value = 1
  galleryActive.value = 0
  selectedColors.value = []
  reviewFilter.value = 0
}

watch(() => product.value?.id, resetProductState)
watch(maxQty, (max) => { if (qty.value > max) qty.value = Math.max(1, max) })
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="breadcrumb" />

      <div v-if="!product" class="empty-state card">
        <h3>Produk tidak ditemukan</h3>
        <p>Produk mungkin sudah dihapus atau tautan tidak valid.</p>
      </div>

      <div v-else>
        <div class="detail-layout">
          <div>
            <a class="detail-media" :href="activeImage" target="_blank" rel="noopener" title="Buka gambar produk" aria-label="Buka gambar produk">
              <ProductArt :category="product.category" :image="activeImage" :alt="product.name" style="width: 78%; height: 78%; color: var(--primary)" />
              <div class="p-flags" style="position: absolute; top: 14px; left: 14px">
                <span v-if="shownDiscount > 0" class="discount-pill">-{{ shownDiscount }}%</span>
                <span v-if="product.flashSale" class="badge badge-danger">Flash Sale</span>
                <span v-if="product.isNew" class="badge badge-primary">Baru</span>
                <span v-if="product.featured" class="badge badge-accent">Unggulan</span>
                <span v-if="product.badge" class="badge badge-accent">{{ product.badge }}</span>
              </div>
            </a>
            <div v-if="galleryThumbs.length > 1" class="gallery-thumbs">
              <button v-for="(image, i) in galleryThumbs" :key="image + i" type="button" :class="{ active: galleryActive === i }" :aria-label="'Lihat gambar ' + (i + 1)" @click="galleryActive = i">
                <ProductArt :category="product.category" :image="image" :alt="product.name" size="44" />
              </button>
            </div>

            <div class="panel shop-panel mt-2">
              <div class="shop-head">
                <span class="shop-avatar">{{ (shopName || 'S').slice(0, 1).toUpperCase() }}</span>
                <div style="min-width: 0; flex: 1">
                  <b>{{ shopName }}</b>
                  <div class="small muted">{{ product.brand }} · {{ categoryName(product.category) }}</div>
                  <div class="small muted">Rating toko {{ rating.toFixed(1) }} · {{ reviewCount }} ulasan</div>
                </div>
                <span v-if="product.official || product.verified" class="badge badge-success">Official</span>
              </div>
              <div class="flex flex-wrap" style="gap: 8px; margin-top: 12px">
                <RouterLink class="btn btn-sm" to="/contact">Chat Admin</RouterLink>
                <RouterLink class="btn btn-sm" :to="{ name: 'products', query: { q: product.brand } }">Produk Brand Lain</RouterLink>
              </div>
            </div>
          </div>

          <div>
            <span class="p-brand" style="font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); font-weight: 700">{{ product.brand }}</span>
            <h1 style="font-size: clamp(24px, 3vw, 32px); margin: 6px 0 8px">{{ product.name }}</h1>

            <div class="flex flex-wrap" style="gap: 12px; margin-bottom: 12px">
              <RatingStars :rating="rating" :count="reviewCount" />
              <span class="small muted">Rating {{ rating.toFixed(1) }}</span>
              <span class="small muted">·</span>
              <span class="small muted">Kategori {{ categoryName(product.category) }}</span>
              <span class="small muted">·</span>
              <span class="small" :style="{ color: outOfStock ? 'var(--danger)' : 'var(--success)', fontWeight: 700 }">
                {{ outOfStock ? 'Stok Habis' : 'Stok ' + availableTotalStock }}
              </span>
              <span class="small muted">· {{ productSoldLabel }}</span>
              <span class="small muted">· {{ productCondition }}</span>
            </div>

            <p class="muted" style="font-size: 14.5px; margin-bottom: 14px">{{ product.tagline }}</p>

            <div class="card card-pad price-panel" style="margin-bottom: 16px; background: var(--surface-2); border-style: dashed">
              <div v-if="product.flashSale && flashSaleTarget" class="mb-2">
                <CountdownTimer :target="flashSaleTarget" on-dark />
              </div>
              <div class="flex flex-wrap" style="align-items: baseline; gap: 12px">
                <span class="price" style="font-size: 28px; color: var(--primary)">{{ formatRupiah(shownPrice) }}</span>
                <span v-if="shownOriginalPrice && shownOriginalPrice > shownPrice" class="price-old" style="font-size: 15px">{{ formatRupiah(shownOriginalPrice) }}</span>
                <span v-if="shownDiscount > 0" class="discount-pill">-{{ shownDiscount }}%</span>
              </div>
              <div v-if="shownSavings > 0" class="price-save" style="margin-top: 4px">Kamu hemat {{ formatRupiah(shownSavings) }}</div>
              <div v-if="selectedLineCount > 1" class="small muted" style="margin-top: 8px">Total pilihan: <b style="color: var(--ink)">{{ formatRupiah(purchasePreviewTotal) }}</b> · {{ selectedQtyTotal }} unit</div>
              <div class="small muted" style="margin-top: 8px">Harga per unit · SKU {{ productSku }}</div>
            </div>

            <div v-if="hasColorVariants" class="field">
              <span class="label">Pilihan Warna <span class="muted small">(bisa pilih lebih dari satu)</span></span>
              <div class="flex flex-wrap gap-sm variant-options">
                <button
                  v-for="c in colorVariants"
                  :key="c.name"
                  type="button"
                  class="variant-chip color-option"
                  :class="{ active: selectedColors.includes(c.name) }"
                  :aria-pressed="selectedColors.includes(c.name)"
                  :title="c.name + (c.stock != null ? ' · stok ' + c.stock : '')"
                  @click="toggleColor(c.name)"
                >
                  <span class="color-swatch" :style="swatchStyle(c)" aria-hidden="true">{{ c.swatch ? '' : c.name.slice(0, 1).toUpperCase() }}</span>
                  <span>{{ c.name }}</span>
                  <small v-if="c.price != null">{{ formatRupiah(c.price) }}</small>
                  <small v-if="c.stock != null">Stok {{ c.stock }}</small>
                </button>
              </div>
              <div class="hint">Pilih satu atau lebih warna. Setiap warna masuk sebagai item terpisah di keranjang.</div>
            </div>

            <div v-if="hasVariants" class="field">
              <span class="label">Pilihan Varian</span>
              <div class="flex flex-wrap gap-sm variant-options">
                <button
                  v-for="v in productVariants"
                  :key="v.name"
                  type="button"
                  class="variant-chip"
                  :class="{ active: selectedVariant === v.name }"
                  :aria-pressed="selectedVariant === v.name"
                  @click="toggleVariant(v.name)"
                >
                  <span>{{ v.name }}</span>
                  <small v-if="v.price != null">{{ formatRupiah(v.price) }}</small>
                  <small v-if="v.stock != null">Stok {{ v.stock }}</small>
                </button>
              </div>
              <div class="hint">Pilih salah satu varian yang tersedia.</div>
            </div>

            <div class="field">
              <span class="label">Jumlah <span class="muted small">per pilihan</span></span>
              <div class="flex flex-wrap" style="gap: 14px">
                <span class="qty-stepper">
                  <button type="button" aria-label="Kurangi" @click="decQty">−</button>
                  <input :value="qty" type="number" min="1" readonly aria-label="Jumlah" />
                  <button type="button" aria-label="Tambah" @click="incQty">+</button>
                </span>
                <span class="small muted">Stok tersedia {{ availableTotalStock }}</span>
                <span v-if="hasColorVariants && activeStock !== availableTotalStock" class="small muted">Stok pilihan {{ activeStock }}</span>
              </div>
            </div>

            <div class="flex flex-wrap" style="gap: 10px; margin: 18px 0">
              <button class="btn btn-primary btn-lg" :disabled="!purchasable" @click="handleAdd">
                <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none" /><circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none" /><path d="M3 4h2l2.4 11h10.2L19 8H6" /></svg>
                Tambah ke Keranjang
              </button>
              <button class="btn btn-accent btn-lg" :disabled="!purchasable" @click="handleBuy">Beli Sekarang</button>
              <button class="btn-icon" :class="{ active: wishlisted }" type="button" aria-label="Wishlist" @click="handleWishlist">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s-7.5-4.6-9.5-9A5.2 5.2 0 0 1 12 5.6 5.2 5.2 0 0 1 21.5 12c-2 4.4-9.5 9-9.5 9z" :fill="wishlisted ? 'currentColor' : 'none'" /></svg>
              </button>
              <button class="btn-icon" type="button" aria-label="Bagikan" @click="share">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></svg>
              </button>
            </div>

            <div class="card card-pad trust-panel" style="font-size: 13px">
              <div class="trust-grid">
                <div><b>Garansi resmi</b><span>Produk original & klaim sesuai ketentuan</span></div>
                <div><b>Pengiriman aman</b><span>Packing rapi, insuransi, tracking resi</span></div>
                <div><b>Retur 7 hari</b><span>Untuk kerusakan sesuai ketentuan</span></div>
                <div><b>Bayar aman</b><span>Transfer, e-wallet, kartu, QRIS, COD</span></div>
              </div>
              <div class="small muted" style="margin-top: 10px">{{ shipNote }}</div>
            </div>
          </div>
        </div>

        <div class="marketplace-tabs">
          <a href="#detail-description">Detail Produk</a>
          <a href="#detail-specs">Spesifikasi</a>
          <a href="#detail-reviews">Ulasan</a>
          <a href="#detail-questions">Tanya Jawab</a>
          <a href="#detail-shipping">Pengiriman</a>
          <a href="#detail-promo">Promo</a>
        </div>

        <div class="detail-extra">
          <div>
            <div id="detail-description" class="panel">
              <h3>Detail Produk</h3>
              <p style="margin-top: 10px">{{ product.description }}</p>
              <p class="muted" style="font-size: 13px">{{ product.tagline }}</p>

              <div v-if="productHighlights.length" class="detail-block">
                <h4>Keunggulan</h4>
                <ul>
                  <li v-for="h in productHighlights" :key="typeof h === 'string' ? h : h.title || h.name || JSON.stringify(h)">
                    <span v-if="typeof h === 'string'">{{ h }}</span>
                    <span v-else><b>{{ h.title || h.name || h.label }}</b> {{ h.description || h.value || h.detail || '' }}</span>
                  </li>
                </ul>
              </div>

              <div v-if="packageContents.length" class="detail-block">
                <h4>Isi Paket</h4>
                <ul>
                  <li v-for="item in packageContents" :key="typeof item === 'string' ? item : item.name || JSON.stringify(item)">{{ typeof item === 'string' ? item : item.name || item.title || JSON.stringify(item) }}</li>
                </ul>
              </div>

              <div class="detail-block">
                <h4>Informasi Tambahan</h4>
                <div class="mini-specs">
                  <div><span>Brand</span><b>{{ product.brand || '-' }}</b></div>
                  <div><span>Kategori</span><b>{{ categoryName(product.category) }}</b></div>
                  <div><span>Kondisi</span><b>{{ productCondition }}</b></div>
                  <div><span>Garansi</span><b>{{ productWarranty || 'Sesuai ketentuan' }}</b></div>
                  <div><span>Asal / Lokasi</span><b>{{ productOrigin || '-' }}</b></div>
                  <div><span>Berat</span><b>{{ productWeight || '-' }}</b></div>
                  <div><span>Dimensi</span><b>{{ productDimensions || '-' }}</b></div>
                  <div><span>SKU</span><b>{{ productSku }}</b></div>
                </div>
              </div>
            </div>

            <div id="detail-specs" class="panel">
              <h3>Spesifikasi Lengkap</h3>
              <table class="spec-table" style="margin-top: 10px">
                <tbody>
                  <tr><td>Brand</td><td>{{ product.brand }}</td></tr>
                  <tr><td>Kategori</td><td>{{ categoryName(product.category) }}</td></tr>
                  <tr><td>Stok</td><td>{{ availableTotalStock }} unit</td></tr>
                  <tr v-for="s in product.specs" :key="s.label"><td>{{ s.label }}</td><td>{{ s.value }}</td></tr>
                  <tr v-for="s in extraSpecs" :key="s.label + s.value"><td>{{ s.label }}</td><td>{{ s.value }}</td></tr>
                </tbody>
              </table>
            </div>

            <div id="detail-reviews" class="panel">
              <h3>Ulasan Pembeli ({{ reviewCount }})</h3>
              <div class="flex flex-wrap" style="gap: 24px; margin: 12px 0 8px">
                <div style="text-align: center; min-width: 110px">
                  <div style="font-size: 34px; font-weight: 800; color: var(--ink)">{{ rating.toFixed(1) }}</div>
                  <RatingStars :rating="rating" />
                  <div class="small muted">{{ reviewCount || 0 }} ulasan</div>
                </div>
                <div style="flex: 1; min-width: 220px">
                  <div v-for="r in ratingDistribution" :key="r.n" class="flex" style="gap: 8px; margin-bottom: 4px; font-size: 12px">
                    <button type="button" class="review-filter-btn" :class="{ active: reviewFilter === r.n }" @click="reviewFilter = reviewFilter === r.n ? 0 : r.n">{{ r.n }} ★</button>
                    <div style="flex: 1; height: 8px; border-radius: 999px; background: var(--surface-2); overflow: hidden">
                      <div style="height: 100%; background: var(--accent); border-radius: 999px" :style="{ width: r.pct + '%' }"></div>
                    </div>
                    <span class="muted" style="width: 34px; text-align: right">{{ r.count }}</span>
                  </div>
                </div>
              </div>
              <div class="flex flex-wrap" style="gap: 8px; margin-bottom: 12px">
                <button type="button" class="btn btn-sm" :class="{ active: !reviewFilter }" @click="reviewFilter = 0">Semua Ulasan</button>
                <button type="button" class="btn btn-sm" @click="reviewFilter = 5">5 Bintang</button>
                <button type="button" class="btn btn-sm" @click="reviewFilter = 4">4 Bintang</button>
              </div>
              <div v-if="!filteredReviews.length" class="muted small">Belum ada ulasan untuk filter ini.</div>
              <div class="review" v-for="r in filteredReviews" :key="r.id">
                <div class="r-head">
                  <span class="avatar">{{ r.name.slice(0, 1) }}</span>
                  <div>
                    <div class="flex" style="gap: 8px"><b>{{ r.name }}</b><span class="badge badge-success">Terverifikasi</span></div>
                    <small>{{ formatDate(r.date) }}</small>
                    <small v-if="r.color || r.variant || r.size" style="display: block">Varian: {{ [r.color, r.size, r.variant].filter(Boolean).join(' · ') }}</small>
                  </div>
                  <RatingStars :rating="r.rating" />
                </div>
                <p>{{ r.text }}</p>
              </div>
            </div>

            <div id="detail-questions" class="panel">
              <h3>Tanya Jawab</h3>
              <div v-if="productQuestions.length">
                <div v-for="(qa, i) in productQuestions" :key="i" class="detail-block">
                  <h4>{{ typeof qa === 'string' ? qa : qa.question || qa.q || qa.title }}</h4>
                  <p v-if="typeof qa !== 'string'" class="small muted">{{ qa.answer || qa.a || qa.description || qa.value || '' }}</p>
                </div>
              </div>
              <p v-else class="muted small">Belum ada pertanyaan khusus untuk produk ini.</p>
              <RouterLink class="btn btn-sm mt-1" to="/contact">Tanya Admin</RouterLink>
            </div>

            <div class="panel">
              <h3>Panduan Pembelian</h3>
              <ol class="small muted" style="padding-left: 18px; line-height: 1.8">
                <li>Pilih varian warna yang tersedia dan jumlah per pilihan.</li>
                <li>Tambahkan ke keranjang atau pilih Beli Sekarang.</li>
                <li>Isi data penerima, alamat, pengiriman, pembayaran, dan voucher.</li>
                <li>Periksa kembali varian, jumlah, harga, ongkir, dan total sebelum pesanan dibuat.</li>
              </ol>
            </div>
          </div>

          <div>
            <div id="detail-promo" class="panel">
              <h3>Promo yang Bisa Kamu Pakai</h3>
              <p class="panel-sub">Klaim voucher di halaman Promo, lalu terapkan di keranjang.</p>
              <div v-for="promo in applicablePromos" :key="promo.id" class="voucher" style="margin-bottom: 10px">
                <div>
                  <div class="v-title">{{ promo.title }}</div>
                  <div v-if="promo.code" class="code">{{ promo.code }}</div>
                  <div class="v-desc">{{ promo.description }}</div>
                </div>
                <RouterLink class="btn btn-sm" to="/promo">Klaim</RouterLink>
              </div>
            </div>

            <div id="detail-shipping" class="panel">
              <h3>Info Pengiriman</h3>
              <ul class="small" style="margin-top: 8px; padding-left: 18px; color: var(--muted); line-height: 1.8">
                <li>Reguler 2-5 hari kerja</li>
                <li>Express 1-2 hari kerja</li>
                <li>Same Day untuk kota terpilih</li>
                <li>{{ freeShipping ? 'Gratis ongkir untuk produk ini' : 'Gratis ongkir min. ' + formatRupiah(FREE_SHIPPING_THRESHOLD) }}</li>
                <li>Biaya reguler {{ formatRupiah(SHIPPING_COSTS.regular) }} · express {{ formatRupiah(SHIPPING_COSTS.express) }} · same day {{ formatRupiah(SHIPPING_COSTS.sameday) }}</li>
                <li>Packing aman & asuransi</li>
                <li>Nomor resi tersedia setelah pengiriman</li>
                <li>Pengiriman ke seluruh Indonesia untuk area yang didukung kurir</li>
              </ul>
            </div>

            <div class="panel">
              <h3>Layanan Pelanggan</h3>
              <ul class="small" style="margin-top: 8px; padding-left: 18px; color: var(--muted); line-height: 1.8">
                <li>Cek stok, varian, harga, dan promo sebelum checkout.</li>
                <li>Klaim kerusakan dengan nomor pesanan, foto produk, dan varian yang dibeli.</li>
                <li>Retur / klaim garansi mengikuti ketentuan produk dan vendor.</li>
                <li>Butuh bantuan? <RouterLink to="/contact">Hubungi CS</RouterLink>.</li>
              </ul>
            </div>

            <div v-if="brandProducts.length" class="panel">
              <h3>Produk Lain dari Brand Ini</h3>
              <div class="grid" style="gap: 12px; margin-top: 12px">
                <ProductCard v-for="p in brandProducts" :key="p.id" :product="p" />
              </div>
            </div>
          </div>
        </div>

        <section class="mt-3">
          <SectionHeader title="Produk Lainnya" subtitle="Kamu mungkin juga suka" />
          <div class="grid grid-4">
            <ProductCard v-for="p in related" :key="p.id" :product="p" />
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-extra { display: grid; grid-template-columns: 3fr 2fr; gap: 24px; align-items: start; margin-top: 36px; }
.variant-chip { border: 1.5px solid var(--border); background: var(--surface); color: var(--ink); border-radius: 12px; padding: 8px 10px; display: inline-flex; align-items: center; gap: 7px; font-weight: 700; font-size: 12.5px; cursor: pointer; }
.variant-chip.active { border-color: var(--primary); background: var(--primary-soft); box-shadow: 0 0 0 3px var(--primary-light); }
.variant-chip small { color: var(--muted); font-weight: 600; }
.color-swatch { width: 22px; height: 22px; border-radius: 50%; border: 1px solid var(--border-strong); display: grid; place-items: center; background: var(--surface-2); color: var(--muted); font-size: 10px; flex: none; }
.color-option.active .color-swatch { border-color: var(--primary); }
.price-panel { }
.shop-panel { }
.shop-head { display: flex; align-items: center; gap: 12px; }
.shop-avatar { width: 44px; height: 44px; border-radius: 12px; background: var(--primary-light); color: var(--primary); display: grid; place-items: center; font-weight: 900; flex: none; }
.trust-panel { }
.trust-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.trust-grid div { border: 1px solid var(--border); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 3px; }
.trust-grid b { color: var(--ink); }
.trust-grid span { color: var(--muted); font-size: 12px; }
.marketplace-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 36px; padding: 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; position: sticky; top: 72px; z-index: 5; }
.marketplace-tabs a { color: var(--ink-soft); border-radius: 999px; padding: 7px 12px; font-size: 13px; font-weight: 700; }
.marketplace-tabs a:hover { background: var(--primary-soft); color: var(--primary); }
.detail-block { border-top: 1px solid var(--border); margin-top: 16px; padding-top: 12px; }
.detail-block h4 { color: var(--ink); margin: 8px 0; }
.mini-specs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.mini-specs div { border: 1px solid var(--border); border-radius: 10px; padding: 9px; display: flex; flex-direction: column; gap: 3px; font-size: 12.5px; }
.mini-specs span { color: var(--muted); }
.mini-specs b { color: var(--ink); overflow-wrap: anywhere; }
.review-filter-btn { border: 1px solid var(--border); background: var(--surface); border-radius: 8px; padding: 3px 7px; width: 42px; font-size: 11px; }
.review-filter-btn.active { border-color: var(--primary); color: var(--primary); background: var(--primary-soft); }
@media (max-width: 960px) { .detail-extra { grid-template-columns: 1fr; } .trust-grid, .mini-specs { grid-template-columns: 1fr; } }
</style>
