<script setup>
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import Breadcrumb from '../components/Breadcrumb.vue'
import { faqs } from '../data/products'

const query = ref('')

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return faqs
  return faqs.filter((f) => (f.q + ' ' + f.a).toLowerCase().includes(q))
})
</script>

<template>
  <div class="section">
    <div class="container" style="max-width: 800px">
      <Breadcrumb :items="[{ label: 'FAQ' }]" />
      <div class="center" style="margin-bottom: 26px">
        <span class="kicker">Bantuan</span>
        <h1 style="margin: 6px 0">Pertanyaan yang Sering Diajukan</h1>
        <p class="muted">Cari jawaban cepat tentang belanja, pembayaran, pengiriman, promo, dan layanan.</p>
      </div>

      <div class="field">
        <input v-model="query" class="input" type="search" placeholder="Cari pertanyaan..." aria-label="Cari FAQ" />
      </div>

      <details v-for="(f, i) in filtered" :key="i" v-reveal class="faq-item" :open="i === 0 && !query">
        <summary>{{ f.q }}</summary>
        <div class="faq-body">{{ f.a }}</div>
      </details>

      <div v-if="!filtered.length" class="empty-state card">
        <h3>Tidak ada jawaban</h3>
        <p>Coba kata kunci lain atau hubungi CS kami.</p>
      </div>

      <div class="card card-pad center mt-3">
        <h3>Masih bingung?</h3>
        <p class="muted small">Tim CS kami siap membantu konsultasi produk dan pesananmu.</p>
        <RouterLink class="btn btn-primary" to="/contact">Hubungi Kami</RouterLink>
      </div>
    </div>
  </div>
</template>
