<script setup>
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import Breadcrumb from '../components/Breadcrumb.vue'
import ProfileModal from '../components/ProfileModal.vue'
import { auth } from '../store/auth'
import { orders } from '../store/orders'
import { cartCount } from '../store/cart'
import { formatRupiah, formatDateTime, initials } from '../utils/format'

const profileOpen = ref(false)

const myEmail = computed(() => (auth.email || '').toLowerCase())

const allMyOrders = computed(() => {
  if (!myEmail.value) return []
  return orders.list
    .filter(
      (o) =>
        (o.userEmail || '').toLowerCase() === myEmail.value ||
        (o.customer?.email || '').toLowerCase() === myEmail.value,
    )
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
})

const recentOrders = computed(() => allMyOrders.value.slice(0, 5))

const stats = computed(() => ({
  orders: allMyOrders.value.length,
  spent: allMyOrders.value
    .filter((o) => o.status !== 'Dibatalkan')
    .reduce((a, o) => a + (o.totals?.grandTotal || 0), 0),
  cart: cartCount.value,
}))

function statusClass(status) {
  return 'status-' + String(status).replace(/\s+/g, '-')
}

const quickLinks = [
  { to: '/', label: 'Jelajahi Katalog Produk' },
  { to: '/cart', label: 'Keranjang Belanja' },
  { to: '/checkout', label: 'Checkout Pesanan' },
  { to: '/orders', label: 'Riwayat Pesanan Saya' },
]
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Dashboard Pelanggan' }]" />

      <div class="section-head">
        <div>
          <span class="kicker">Dashboard Pelanggan</span>
          <h1 style="margin: 0">Selamat datang, {{ auth.name || 'Pelanggan' }}</h1>
          <p class="sub">Kelola keranjang belanja, lakukan checkout, dan pantau riwayat pesanan Anda.</p>
        </div>
        <RouterLink class="btn btn-primary" to="/">Lihat Katalog Produk</RouterLink>
      </div>

      <div class="grid grid-3 stat-grid" style="margin-bottom: 24px">
        <div class="stat-card">
          <div class="s-label">Total Pesanan Saya</div>
          <div class="s-val">{{ stats.orders }}</div>
        </div>
        <div class="stat-card">
          <div class="s-label">Total Belanja</div>
          <div class="s-val" style="font-size: 18px">{{ formatRupiah(stats.spent) }}</div>
        </div>
        <div class="stat-card">
          <div class="s-label">Produk di Keranjang</div>
          <div class="s-val">{{ stats.cart }}</div>
        </div>
      </div>

      <div class="checkout-grid">
        <div>
          <div class="panel">
            <div class="flex-between mb-2">
              <h3 style="margin: 0">Riwayat Pesanan Terakhir</h3>
              <RouterLink class="btn btn-ghost btn-sm" to="/orders">Semua Pesanan →</RouterLink>
            </div>
            <div v-if="!recentOrders.length" class="muted small mt-1">
              Belum ada pesanan. <RouterLink to="/">Belanja sekarang</RouterLink>
            </div>
            <div
              v-for="order in recentOrders"
              :key="order.id"
              class="flex-between"
              style="padding: 10px 0; border-bottom: 1px solid var(--border); gap: 10px"
            >
              <div style="min-width: 0">
                <RouterLink
                  :to="{ name: 'order-success', params: { id: order.id } }"
                  style="color: var(--ink); font-weight: 600; font-size: 13.5px"
                >
                  {{ order.id }}
                </RouterLink>
                <div class="small muted">{{ formatDateTime(order.createdAt) }} · {{ order.items.length }} produk</div>
              </div>
              <div style="text-align: right; flex: none">
                <span class="order-status" :class="statusClass(order.status)">{{ order.status }}</span>
                <div class="small" style="margin-top: 3px; color: var(--ink); font-weight: 700">
                  {{ formatRupiah(order.totals?.grandTotal || 0) }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div class="panel">
            <div class="flex-between mb-2">
              <h3 style="margin: 0">Profil Saya</h3>
              <button type="button" class="btn btn-sm btn-primary" @click="profileOpen = true">Edit Profil</button>
            </div>
            <div class="flex" style="gap: 12px; align-items: center">
              <img v-if="auth.avatar" :src="auth.avatar" alt="Foto profil" style="width: 46px; height: 46px; border-radius: 50%; object-fit: cover; display: block; flex: none; border: 2px solid var(--border)" />
              <span v-else style="width: 46px; height: 46px; border-radius: 50%; background: var(--primary); color: #fff; display: grid; place-items: center; font-size: 15px; font-weight: 800; flex: none">{{ initials(auth.name || 'U') }}</span>
              <div style="min-width: 0">
                <b style="color: var(--ink); display: block">{{ auth.name || 'Pelanggan' }}</b>
                <div class="small muted">{{ auth.email || '-' }}</div>
                <div class="small muted">{{ auth.phone || '-' }}</div>
                <span class="badge badge-primary" style="margin-top: 4px">User (Pelanggan)</span>
              </div>
            </div>
          </div>

          <div class="panel">
            <h3>Menu Pelanggan</h3>
            <div class="stack mt-1">
              <RouterLink
                v-for="l in quickLinks"
                :key="l.to"
                :to="l.to"
                class="flex"
                style="gap: 10px; padding: 11px 13px; border: 1px solid var(--border); border-radius: 10px; color: var(--ink); font-weight: 600; font-size: 13.5px; background: var(--surface-2)"
              >
                {{ l.label }} <span class="muted" style="margin-left: auto">→</span>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ProfileModal v-model:open="profileOpen" />
  </div>
</template>
