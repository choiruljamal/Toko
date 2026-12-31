<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import ProductArt from '../components/ProductArt.vue'
import { catalog } from '../store/catalog'
import { formatRupiah, productImage } from '../utils/format'

const featuredProducts = computed(() => {
  const featured = catalog.products.filter((p) => p.featured)
  const pool = featured.length >= 6 ? featured : catalog.products
  return pool.slice(0, 6)
})
</script>

<template>
  <div class="home-page">
    <!-- Hero Section -->
    <section class="home-hero">
      <div class="container home-hero-inner">
        <div class="home-hero-copy">
          <h1>Elektronik Modern untuk Kebutuhan Harian Anda</h1>
          <p>
            Jamal Elektronik Store menyediakan perangkat teknologi original bergaransi resmi dengan kualitas terbaik dan harga yang bersahabat.
          </p>
          <div class="home-actions">
            <RouterLink class="btn btn-primary btn-lg" to="/products">Lihat Produk</RouterLink>
          </div>
        </div>

        <div class="home-hero-visual">
          <div class="home-hero-frame">
            <div class="hero-glow"></div>
            <img src="/products/laptop.jpg" alt="Perangkat elektronik unggulan Jamal Elektronik Store" class="hero-photo" />
            <div class="hero-chip">
              <span class="hero-chip-dot"></span>
              <span>Garansi Resmi · Produk Original</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Produk Unggulan (4-6 kartu sederhana: foto, nama, harga) -->
    <section class="home-section">
      <div class="container">
        <div class="featured-header">
          <div>
            <h2>Produk Unggulan</h2>
            <p>Pilihan perangkat elektronik terbaik dari katalog kami.</p>
          </div>
        </div>

        <div class="featured-grid">
          <RouterLink
            v-for="product in featuredProducts"
            :key="product.id"
            :to="{ name: 'product-detail', params: { id: product.id } }"
            class="featured-card"
          >
            <div class="featured-media">
              <ProductArt :category="product.category" :image="productImage(product)" :alt="product.name" />
            </div>
            <div class="featured-info">
              <h3>{{ product.name }}</h3>
              <div class="featured-price">{{ formatRupiah(product.price) }}</div>
            </div>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-page {
  background: var(--bg);
}

.home-hero {
  background: linear-gradient(160deg, var(--surface) 0%, var(--bg) 100%);
  border-bottom: 1px solid var(--border);
  padding: 72px 0;
}

.home-hero-inner {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(280px, 0.95fr);
  gap: 52px;
  align-items: center;
}

.home-hero h1 {
  margin: 0 0 16px;
  max-width: 580px;
  font-size: clamp(32px, 4vw, 48px);
  letter-spacing: -0.03em;
  color: var(--ink);
}

.home-hero p {
  max-width: 520px;
  margin: 0;
  color: var(--muted);
  font-size: 17px;
  line-height: 1.65;
}

.home-actions {
  margin-top: 28px;
}

.home-hero-visual {
  display: grid;
  place-items: center;
}

.home-hero-frame {
  position: relative;
  width: min(100%, 440px);
  aspect-ratio: 4 / 3;
  padding: 18px;
  border: 1px solid var(--border);
  border-radius: 26px;
  background: var(--surface);
  box-shadow: var(--shadow-lg);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.hero-glow {
  position: absolute;
  inset: 12%;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(15, 118, 110, 0.14), transparent 70%);
  pointer-events: none;
}

.hero-photo {
  position: relative;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 18px;
}

.hero-chip {
  position: absolute;
  bottom: 28px;
  left: 28px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(30, 41, 59, 0.86);
  backdrop-filter: blur(8px);
  color: #f8fafc;
  font-size: 12px;
  font-weight: 600;
}

.hero-chip-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #2dd4bf;
}

.home-section {
  padding: 64px 0 24px;
}

.featured-header {
  margin-bottom: 28px;
}

.featured-header h2 {
  margin: 0 0 6px;
  font-size: clamp(24px, 3vw, 30px);
}

.featured-header p {
  margin: 0;
  color: var(--muted);
  font-size: 15px;
}

.featured-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.featured-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 18px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.22s var(--ease), box-shadow 0.22s var(--ease), border-color 0.22s ease;
  color: inherit;
}

.featured-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
  border-color: var(--primary);
}

.featured-media {
  aspect-ratio: 4 / 3;
  background: var(--surface-2);
  padding: 18px;
  display: grid;
  place-items: center;
  overflow: hidden;
}

.featured-media :deep(.product-art-img),
.featured-media :deep(img),
.featured-media :deep(svg) {
  max-height: 100%;
  max-width: 100%;
  object-fit: contain;
  border-radius: 10px;
}

.featured-info {
  padding: 18px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.featured-info h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: var(--ink);
  line-height: 1.35;
}

.featured-price {
  font-size: 17px;
  font-weight: 800;
  color: var(--primary);
}

@media (max-width: 960px) {
  .featured-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 820px) {
  .home-hero {
    padding: 48px 0;
  }

  .home-hero-inner {
    grid-template-columns: 1fr;
    gap: 32px;
  }
}

@media (max-width: 560px) {
  .featured-grid {
    grid-template-columns: 1fr;
  }

  .home-actions .btn {
    width: 100%;
  }
}
</style>
