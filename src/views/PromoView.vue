<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import ProductCard from '../components/ProductCard.vue'
import SectionHeader from '../components/SectionHeader.vue'
import CountdownTimer from '../components/CountdownTimer.vue'
import Breadcrumb from '../components/Breadcrumb.vue'
import { catalog } from '../store/catalog'
import { claimedVouchers, claimVoucher, isClaimed } from '../store/vouchers'
import { toast } from '../store/toasts'
import { discountPercent, formatRupiah } from '../utils/format'
import { promoConditions } from '../data/promos'

const activePromos = computed(() => catalog.promos.filter((p) => p.active !== false))

const voucherPromos = computed(() => activePromos.value.filter((p) => p.code))

const flashSaleProducts = computed(() => {
  const discounted = catalog.products.filter((p) => (Number(p.originalPrice) || 0) > (Number(p.price) || 0))
  const flash = discounted.filter((p) => p.flashSale)
  return [...(flash.length ? flash : discounted)].sort((a, b) => discountPercent(b) - discountPercent(a)).slice(0, 8)
})

const discountedProducts = computed(() =>
  [...catalog.products.filter((p) => (Number(p.originalPrice) || 0) > (Number(p.price) || 0))].sort((a, b) => discountPercent(b) - discountPercent(a)).slice(0, 8),
)

const bundlePromos = computed(() => activePromos.value.filter((p) => p.type === 'bundle' || p.type === 'cashback' || p.type === 'member' || p.type === 'shipping'))
const flashSaleEndsAt = Date.now() + 1000 * 60 * 60 * 24 * 2

function handleClaim(promo) {
  if (isClaimed(promo.code)) {
    toast.warn('Voucher sudah kamu klaim.')
    return
  }
  claimVoucher(promo.code)
  toast.success(`Voucher ${promo.code} berhasil diklaim!`)
}

async function copyCode(code) {
  try {
    await navigator.clipboard.writeText(code)
    toast.success('Kode voucher disalin.')
  } catch {
    toast.warn('Gagal menyalin. Salin manual kode: ' + code)
  }
}
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Promo' }]" />

      <section class="promo-card" style="background: linear-gradient(120deg, #1d4ed8, #0f172a); min-height: 200px; margin-bottom: 30px">
        <div>
          <span class="promo-tag">Promo & Diskon</span>
          <h1 style="color: #fff; margin-top: 12px; font-size: clamp(26px,3.5vw,38px)">Promo Spesial Jamal Elektronik Store</h1>
          <p style="max-width: 560px">Flash sale, voucher potongan harga, gratis ongkir, cashback, bundling, dan diskon member. Klaim voucher dulu, terapkan di keranjang saat checkout!</p>
        </div>
        <RouterLink class="btn btn-accent btn-lg" :to="{ name: 'products', query: { discounted: '1' } }">Belanja Produk Diskon →</RouterLink>
      </section>

      <div v-reveal class="card card-pad mb-2" style="display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap">
        <div>
          <span class="kicker" style="color: var(--danger)">Flash Sale</span>
          <h2 style="margin: 4px 0">Diskon Kilat, Stok Terbatas!</h2>
          <p class="muted" style="margin: 0">Buruan belanja sebelum promo berakhir.</p>
        </div>
        <CountdownTimer :target="flashSaleEndsAt" />
      </div>

      <section class="section-sm">
        <SectionHeader kicker="Voucher" title="Kode Voucher Terbaru" subtitle="Klaim voucher gratis, lalu pakai di keranjang. Perhatikan syarat minimum belanja." />
        <div class="grid grid-2">
          <div v-for="(promo, i) in voucherPromos" :key="promo.id" v-reveal class="voucher" :style="{ transitionDelay: i * 50 + 'ms' }">
            <div style="flex: 1; min-width: 0">
              <div class="v-title">{{ promo.title }}</div>
              <div class="v-desc" style="margin: 4px 0">{{ promo.description }}</div>
              <div class="flex flex-wrap gap-sm" style="margin-top: 8px">
                <span class="code" style="background: var(--surface-2); padding: 3px 8px; border-radius: 6px">{{ promo.code }}</span>
                <button class="btn btn-ghost btn-sm" @click="copyCode(promo.code)">Salin</button>
              </div>
              <ul class="small muted" style="margin: 8px 0 0; padding-left: 16px">
                <li v-for="t in promo.terms || []" :key="t">{{ t }}</li>
                <li v-if="promo.minSpend">Min. belanja {{ formatRupiah(promo.minSpend) }}</li>
              </ul>
            </div>
            <button class="btn btn-primary btn-sm" :disabled="isClaimed(promo.code)" @click="handleClaim(promo)">
              {{ isClaimed(promo.code) ? 'Sudah Diklaim' : 'Klaim' }}
            </button>
          </div>
        </div>

        <div v-if="claimedVouchers.codes.length" class="mt-2">
          <span class="label">Voucher kamu:</span>
          <div class="tag-list">
            <span v-for="c in claimedVouchers.codes" :key="c" class="voucher-chip">{{ c }}</span>
          </div>
          <RouterLink class="btn btn-primary mt-2" to="/cart">Belanja & Pakai Voucher</RouterLink>
        </div>
      </section>

      <section class="section-sm">
        <SectionHeader kicker="Flash Sale" title="Produk Flash Sale" link="/products" :link-label="'Semua'" />
        <div class="grid grid-4">
          <ProductCard v-for="(p, i) in flashSaleProducts" :key="p.id" v-reveal :product="p" :delay="(i % 4) * 60" />
        </div>
      </section>

      <section class="section-sm" style="background: var(--surface); border-radius: var(--radius-lg); padding-left: 18px; padding-right: 18px">
        <SectionHeader kicker="Diskon" title="Produk Diskon Terbaik" subtitle="Urutan diskon persen terbesar untuk kamu." />
        <div class="grid grid-4">
          <ProductCard v-for="(p, i) in discountedProducts" :key="p.id" v-reveal :product="p" :delay="(i % 4) * 60" />
        </div>
      </section>

      <section class="section-sm">
        <SectionHeader kicker="Spesial Lain" title="Promo Bundling, Cashback & Lainnya" />
        <div class="grid grid-3">
          <div v-for="(promo, i) in bundlePromos" :key="promo.id" v-reveal class="promo-card" :style="{ background: promo.gradient || 'linear-gradient(135deg,#1d4ed8,#3b82f6)', transitionDelay: i * 60 + 'ms' }">
            <span class="promo-tag">{{ promo.tag }}</span>
            <div>
              <h3>{{ promo.title }}</h3>
              <p>{{ promo.description }}</p>
            </div>
            <ul class="small" style="margin: 0; padding-left: 16px; color: rgba(255,255,255,.85)">
              <li v-for="t in promo.terms || []" :key="t">{{ t }}</li>
            </ul>
            <RouterLink v-if="promo.type === 'member' && promo.code" class="btn btn-sm" style="background: rgba(255,255,255,.18); border-color: rgba(255,255,255,.3); color: #fff; align-self: flex-start" to="/cart">
              Pakai {{ promo.code }}
            </RouterLink>
          </div>
        </div>
      </section>

      <section class="section-sm">
        <div class="card card-pad">
          <h3>Syarat & Ketentuan Promo</h3>
          <p class="muted" style="margin-top: 8px">{{ promoConditions }}</p>
          <ul class="small muted">
            <li>Voucher hanya bisa dipakai satu kali per pengguna kecuali disebutkan lain.</li>
            <li>Kode voucher tidak dapat diuangkan atau dipindahtangankan.</li>
            <li>Jamal Elektronik Store berhak mengubah atau mengakhiri promo sewaktu-waktu.</li>
            <li>Biaya pengiriman, pajak, dan biaya lain mengikuti ketentuan terpisah bila berlaku.</li>
            <li>Keluhan promo disampaikan maks. 1x24 jam setelah pembelian dengan nomor pesanan.</li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
