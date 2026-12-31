<script setup>
import { RouterLink } from 'vue-router'
import Breadcrumb from '../components/Breadcrumb.vue'
import SectionHeader from '../components/SectionHeader.vue'
import { STORE_NAME, STORE_EMAIL, STORE_PHONE, STORE_ADDRESS } from '../utils/format'

const values = [
  { title: 'Produk Original', desc: 'Semua perangkat dijamin original, spesifikasi sesuai, dan dilindungi garansi resmi.' },
  { title: 'Harga Bersahabat', desc: 'Harga kompetitif dengan promo, diskon, cashback, dan bundling. Tidak ada biaya tersembunyi.' },
  { title: 'Pengiriman Cepat', desc: 'Kirim ke seluruh Indonesia, packing aman, tracking resi, dan gratis ongkir terpilih.' },
  { title: 'CS Responsif', desc: 'Tim customer service siap membantu konsultasi produk, keluhan, retur, dan klaim garansi.' },
]

const milestones = [
  { year: '2016', text: 'Jamal Elektronik Store hadir sebagai toko elektronik lokal di Bandung.' },
  { year: '2018', text: 'Membuka toko online dan katalog smartphone, laptop, audio, TV, dan aksesoris.' },
  { year: '2021', text: 'Menambah layanan pengiriman nasional, garansi resmi, dan promo member.' },
  { year: '2024', text: 'Meluncurkan kategori smart home, gaming, kamera, dan perangkat audio premium.' },
  { year: '2026', text: 'Platform baru dengan tiga portal login: User, Admin, dan Operator.' },
]

</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Tentang' }]" />

      <div class="cta-band" style="margin-bottom: 30px">
        <div>
          <span class="kicker" style="color: var(--accent-light)">Tentang Kami</span>
          <h1 style="color: #fff; margin: 6px 0">{{ STORE_NAME }}</h1>
          <p style="max-width: 560px">Toko elektronik terpercaya yang menyediakan perangkat teknologi original dengan harga bersahabat, promo menarik, dan pelayanan yang mengutamakan kenyamanan pembeli.</p>
        </div>
        <RouterLink class="btn btn-accent btn-lg" to="/products">Belanja Sekarang</RouterLink>
      </div>

      <section class="section-sm">
        <div class="grid grid-2">
          <div v-reveal>
            <span class="kicker">Cerita Kami</span>
            <h2>Dari Toko Lokal ke Toko Online Terpercaya</h2>
            <p>
              Berawal dari kios elektronik keluarga di Bandung, {{ STORE_NAME }} kini melayani pembeli dari seluruh Indonesia. Kami percaya teknologi berkualitas tidak harus mahal: pembeli berhak mendapat produk original, informasi jujur, harga jelas, dan layanan yang membantu.
            </p>
            <p>Katalog kami mencakup smartphone, laptop, tablet, TV, audio, kamera, gaming, smart home, jaringan, hingga perangkat kreatif. Setiap produk kami pilih untuk performa, kualitas, dan nilai.</p>
          </div>
          <div v-reveal style="transition-delay: 100ms">
            <span class="kicker">Misi & Visi</span>
            <h3>Misi</h3>
            <p>Menyediakan perangkat elektronik original berkualitas dengan harga kompetitif, promo adil, dan pelayanan ramah untuk semua kalangan.</p>
            <h3 style="margin-top: 14px">Visi</h3>
            <p>Menjadi toko elektronik pilihan utama di Indonesia yang jujur, cepat, dan terpercaya.</p>
          </div>
        </div>
      </section>

      <section class="section-sm">
        <SectionHeader kicker="Nilai Kami" title="Apa yang Membuat Kami Berbeda" />
        <div class="grid grid-4">
          <div v-for="(v, i) in values" :key="v.title" v-reveal class="card card-pad" :style="{ transitionDelay: i * 60 + 'ms' }">
            <h3 style="font-size: 15px">{{ v.title }}</h3>
            <p class="muted small" style="margin: 6px 0 0">{{ v.desc }}</p>
          </div>
        </div>
      </section>

      <section class="section-sm">
        <SectionHeader kicker="Perjalanan" title="Milestone" />
        <div class="card card-pad">
          <div v-for="m in milestones" :key="m.year" class="flex" style="gap: 16px; padding: 12px 0; border-bottom: 1px solid var(--border); last-child: border:none">
            <b style="color: var(--primary); font-size: 18px; min-width: 56px">{{ m.year }}</b>
            <span style="font-size: 14px; color: var(--ink-soft)">{{ m.text }}</span>
          </div>
        </div>
      </section>

      <section class="section-sm">
        <div class="card card-pad">
          <h3>Kontak & Lokasi</h3>
          <div class="grid grid-3 mt-1" style="gap: 14px">
            <div><div class="small label">Alamat</div><p class="small" style="margin: 4px 0 0; color: var(--ink-soft)">{{ STORE_ADDRESS }}</p></div>
            <div><div class="small label">Telepon</div><p class="small" style="margin: 4px 0 0; color: var(--ink-soft)">{{ STORE_PHONE }}</p></div>
            <div><div class="small label">Email</div><p class="small" style="margin: 4px 0 0; color: var(--ink-soft)">{{ STORE_EMAIL }}</p></div>
          </div>
          <RouterLink class="btn btn-primary mt-2" to="/contact">Kirim Pesan</RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>
