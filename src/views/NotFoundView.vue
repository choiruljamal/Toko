<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="section">
    <div class="container center" style="max-width: 560px; padding: 60px 20px">
      <div style="font-size: 64px; font-weight: 800; color: var(--primary); letter-spacing: -0.03em">404</div>
      <h1 style="font-size: 24px">Halaman Tidak Ditemukan</h1>
      <p class="muted">Halaman yang kamu cari mungkin dipindahkan, dihapus, atau tautannya salah.</p>
      <div class="flex" style="justify-content: center; gap: 10px; flex-wrap: wrap; margin-top: 18px">
        <RouterLink class="btn" to="/products">Cari Produk</RouterLink>
      </div>
    </div>
  </div>
</template>
