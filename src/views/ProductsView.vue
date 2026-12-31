<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ProductCard from '../components/ProductCard.vue'
import { catalog, categories, categoryName } from '../store/catalog'

const route = useRoute()
const router = useRouter()

const search = ref('')
const category = ref('')
const brand = ref('')
const sort = ref('relevance')
const priceRange = ref('')
const discountedOnly = ref(false)
const flashSaleOnly = ref(false)

const priceRanges = [
  { key: 'under-2m', label: '< Rp2.000.000', min: 0, max: 2000000 },
  { key: '2m-5m', label: 'Rp2.000.000 – Rp5.000.000', min: 2000000, max: 5000000 },
  { key: '5m-10m', label: 'Rp5.000.000 – Rp10.000.000', min: 5000000, max: 10000000 },
  { key: 'over-10m', label: '≥ Rp10.000.000', min: 10000000, max: null },
]

const sortOptions = [
  { key: 'relevance', label: 'Rekomendasi' },
  { key: 'newest', label: 'Terbaru' },
  { key: 'price-asc', label: 'Harga Terendah' },
  { key: 'price-desc', label: 'Harga Tertinggi' },
  { key: 'rating', label: 'Rating Tertinggi' },
  { key: 'discount', label: 'Diskon Terbesar' },
  { key: 'name', label: 'Nama A-Z' },
]

function syncFromRoute() {
  const q = route.query
  search.value = typeof q.q === 'string' ? q.q : ''
  category.value = typeof q.category === 'string' ? q.category : ''
  brand.value = typeof q.brand === 'string' ? q.brand : ''
  sort.value = typeof q.sort === 'string' ? q.sort : 'relevance'
  priceRange.value = typeof q.price === 'string' && priceRanges.some((r) => r.key === q.price) ? q.price : ''
  discountedOnly.value = q.discounted === '1' || q.discounted === 'true'
  flashSaleOnly.value = q.flashSale === '1' || q.flashSale === 'true'
}

syncFromRoute()
watch(() => route.query, syncFromRoute)

function updateRoute() {
  const query = {}
  if (search.value.trim()) query.q = search.value.trim()
  if (category.value) query.category = category.value
  if (brand.value) query.brand = brand.value
  if (sort.value !== 'relevance') query.sort = sort.value
  if (priceRange.value) query.price = priceRange.value
  if (discountedOnly.value) query.discounted = '1'
  if (flashSaleOnly.value) query.flashSale = '1'
  const targetName = route.name === 'home' ? 'home' : 'products'
  router.replace({ name: targetName, query })
}

let skipRouteReset = false
watch([search, category, brand, sort, priceRange, discountedOnly, flashSaleOnly], () => {
  if (skipRouteReset) return
  updateRoute()
})

const discountOf = (p) => {
  const original = Number(p.originalPrice) || 0
  const price = Number(p.price) || 0
  return original > price ? Math.round(((original - price) / original) * 100) : 0
}

const filtered = computed(() => {
  let list = [...catalog.products]

  if (category.value) list = list.filter((p) => p.category === category.value)
  if (brand.value) list = list.filter((p) => p.brand === brand.value)
  if (discountedOnly.value) list = list.filter((p) => (Number(p.originalPrice) || 0) > (Number(p.price) || 0))
  if (flashSaleOnly.value) list = list.filter((p) => p.flashSale || (Number(p.originalPrice) || 0) > (Number(p.price) || 0))

  const q = search.value.trim().toLowerCase()
  if (q) {
    list = list.filter((p) => {
      const haystack = [p.name, p.brand, p.category, p.tagline, p.description, categoryName(p.category), ...(p.specs || []).map((s) => s.value)]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }

  const selectedRange = priceRanges.find((r) => r.key === priceRange.value)
  if (selectedRange) {
    list = list.filter((p) => {
      const price = Number(p.price) || 0
      if (selectedRange.min != null && price < selectedRange.min) return false
      if (selectedRange.max != null && price >= selectedRange.max) return false
      return true
    })
  }

  switch (sort.value) {
    case 'newest':
      list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0) || String(a.id).localeCompare(String(b.id)))
      break
    case 'price-asc': list.sort((a, b) => a.price - b.price); break
    case 'price-desc': list.sort((a, b) => b.price - a.price); break
    case 'rating': list.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break
    case 'discount': list.sort((a, b) => discountOf(b) - discountOf(a)); break
    case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break
    default: break
  }

  return list
})

const availableBrands = computed(() => [...new Set(catalog.products.map((p) => p.brand))].sort())

const activeFilters = computed(() => {
  const chips = []
  if (search.value) chips.push({ key: 'search', label: `Cari: ${search.value}` })
  if (category.value) chips.push({ key: 'category', label: categoryName(category.value) })
  if (brand.value) chips.push({ key: 'brand', label: brand.value })
  const selectedRange = priceRanges.find((r) => r.key === priceRange.value)
  if (selectedRange) chips.push({ key: 'price', label: `Harga: ${selectedRange.label}` })
  if (discountedOnly.value) chips.push({ key: 'discounted', label: 'Diskon' })
  if (flashSaleOnly.value) chips.push({ key: 'flashSale', label: 'Flash Sale' })
  return chips
})

function clearFilter(key) {
  if (key === 'search') search.value = ''
  if (key === 'category') category.value = ''
  if (key === 'brand') brand.value = ''
  if (key === 'price') priceRange.value = ''
  if (key === 'discounted') discountedOnly.value = false
  if (key === 'flashSale') flashSaleOnly.value = false
}

function clearAll() {
  search.value = ''
  category.value = ''
  brand.value = ''
  sort.value = 'relevance'
  priceRange.value = ''
  discountedOnly.value = false
  flashSaleOnly.value = false
  updateRoute()
}
</script>

<template>
  <div class="section products-section">
    <div class="container">
      <div class="section-head" style="margin-bottom: 18px">
        <div>
          <span class="kicker">Produk</span>
          <h1 style="margin: 0">Semua Produk Elektronik</h1>
          <p class="muted" style="margin-top: 4px">{{ filtered.length }} produk ditemukan</p>
        </div>
      </div>

      <div class="products-layout">
        <aside class="products-sidebar card card-pad" aria-label="Kategori dan filter produk">
          <div class="sidebar-block">
            <label class="label" for="f-category">Kategori Produk</label>
            <select id="f-category" v-model="category" class="select">
              <option value="">Semua Kategori</option>
              <option v-for="c in categories" :key="c.key" :value="c.key">{{ c.name }}</option>
            </select>
          </div>

          <div class="sidebar-block">
            <h3>Filter</h3>
            <div class="sidebar-field">
              <label class="label" for="f-search">Cari</label>
              <input id="f-search" v-model="search" class="input" type="search" placeholder="Nama produk, brand..." />
            </div>
            <div class="sidebar-field">
              <label class="label" for="f-brand">Brand</label>
              <select id="f-brand" v-model="brand" class="select">
                <option value="">Semua Brand</option>
                <option v-for="b in availableBrands" :key="b" :value="b">{{ b }}</option>
              </select>
            </div>
            <div class="sidebar-field">
              <label class="label" for="f-price">Harga</label>
              <select id="f-price" v-model="priceRange" class="select">
                <option value="">Semua Harga</option>
                <option v-for="r in priceRanges" :key="r.key" :value="r.key">{{ r.label }}</option>
              </select>
            </div>
            <div class="sidebar-field">
              <label class="label" for="f-sort">Urutkan</label>
              <select id="f-sort" v-model="sort" class="select">
                <option v-for="s in sortOptions" :key="s.key" :value="s.key">{{ s.label }}</option>
              </select>
            </div>
            <div class="sidebar-checks">
              <label class="checkbox"><input v-model="discountedOnly" type="checkbox" /> Hanya Diskon</label>
              <label class="checkbox"><input v-model="flashSaleOnly" type="checkbox" /> Flash Sale</label>
            </div>
            <button class="btn btn-ghost btn-sm btn-block" @click="clearAll">Reset Filter</button>
          </div>
        </aside>

        <div class="products-main">
          <div v-if="activeFilters.length" class="tag-list mb-2">
            <span v-for="chip in activeFilters" :key="chip.key" class="voucher-chip" style="background: var(--primary-light); color: var(--primary-dark)">
              {{ chip.label }} <button @click="clearFilter(chip.key)">×</button>
            </span>
          </div>

          <div v-if="filtered.length" class="grid grid-4 products-grid">
            <ProductCard v-for="(p, i) in filtered" :key="p.id" v-reveal :product="p" :delay="(i % 4) * 50" />
          </div>

          <div v-else class="empty-state card">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3M8 8l6 6M14 8l-6 6" /></svg>
            <h3>Produk tidak ditemukan</h3>
            <p>Coba kata kunci lain, reset filter, atau lihat semua produk.</p>
            <button class="btn btn-primary" @click="clearAll">Reset & Lihat Semua</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.products-layout {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.products-sidebar {
  position: sticky;
  top: 88px;
  max-height: calc(100vh - 108px);
  overflow-y: auto;
  margin-bottom: 0;
}

.products-main { min-width: 0; }
.sidebar-block + .sidebar-block { margin-top: 22px; }
.sidebar-block h3 { margin-bottom: 12px; }
.sidebar-field { margin-bottom: 14px; }
.sidebar-field .label { margin-bottom: 6px; }
.sidebar-block .label { display: block; margin-bottom: 6px; }

.sidebar-checks { display: grid; gap: 8px; margin: 4px 0 14px; }
.products-grid { grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); }

@media (max-width: 960px) {
  .products-layout { grid-template-columns: 1fr; }
  .products-sidebar {
    position: static;
    max-height: none;
    overflow-y: visible;
  }
}
</style>
