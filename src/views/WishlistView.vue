<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import ProductCard from '../components/ProductCard.vue'
import Breadcrumb from '../components/Breadcrumb.vue'
import SectionHeader from '../components/SectionHeader.vue'
import { wishlist, clearWishlist } from '../store/wishlist'
import { catalog } from '../store/catalog'

const wishlistedProducts = computed(() => catalog.products.filter((p) => wishlist.ids.includes(p.id)))

const suggestions = computed(() => {
  const inList = new Set(wishlist.ids)
  const discounted = catalog.products.filter((p) => (Number(p.originalPrice) || 0) > (Number(p.price) || 0) && !inList.has(p.id))
  const rest = catalog.products.filter((p) => !inList.has(p.id))
  return [...discounted, ...rest.filter((p) => !discounted.includes(p))].slice(0, 4)
})
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Wishlist' }]" />
      <div class="section-head">
        <div>
          <span class="kicker">Favorit</span>
          <h1 style="margin: 0">Wishlist Saya</h1>
          <p class="muted" style="margin-top: 4px">{{ wishlistedProducts.length }} produk disimpan</p>
        </div>
        <button v-if="wishlistedProducts.length" class="btn btn-ghost btn-sm" style="color: var(--danger)" @click="clearWishlist()">Kosongkan</button>
      </div>

      <div v-if="wishlistedProducts.length" class="grid grid-4">
        <ProductCard v-for="p in wishlistedProducts" :key="p.id" :product="p" />
      </div>

      <div v-else class="empty-state card">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 21s-7.5-4.6-9.5-9A5.2 5.2 0 0 1 12 5.6 5.2 5.2 0 0 1 21.5 12c-2 4.4-9.5 9-9.5 9z" /></svg>
        <h3>Wishlist kosong</h3>
        <p>Simpan produk favoritmu untuk dibandingkan atau dibeli nanti.</p>
        <RouterLink class="btn btn-primary" to="/products">Cari Produk</RouterLink>
      </div>

      <section class="mt-3">
        <SectionHeader kicker="Rekomendasi" title="Mungkin Kamu Suka" />
        <div class="grid grid-4">
          <ProductCard v-for="p in suggestions" :key="p.id" :product="p" />
        </div>
      </section>
    </div>
  </div>
</template>
