<script setup>
import { ref, computed } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import Breadcrumb from '../components/Breadcrumb.vue'
import ProductArt from '../components/ProductArt.vue'
import { orders, cancelOrder, findOrder, ORDER_STATUSES, isBankPaymentMethod } from '../store/orders'
import { addToCart } from '../store/cart'
import { findProduct } from '../store/catalog'
import { auth } from '../store/auth'
import { toast } from '../store/toasts'
import { buildOrderReceipt, printReceipt } from '../store/receipt'
import { formatRupiah, formatDateTime, productImage } from '../utils/format'

const router = useRouter()

const statusFilter = ref('')
const search = ref('')
const mineOnly = ref(true)
const expanded = ref(null)

const shippingMethodNames = { regular: 'Reguler', express: 'Express', sameday: 'Same Day' }

const myEmail = computed(() => (auth.email || '').toLowerCase())
const isCustomer = computed(() => !auth.role || auth.role === 'user')

const filtered = computed(() => {
  let list = [...orders.list]
  if (statusFilter.value) list = list.filter((o) => o.status === statusFilter.value)
  if ((isCustomer.value || mineOnly.value) && myEmail.value) {
    list = list.filter((o) => (o.userEmail || o.customer?.email || '').toLowerCase() === myEmail.value || (o.customer?.email || '').toLowerCase() === myEmail.value)
  }
  const q = search.value.trim().toLowerCase()
  if (q) {
    list = list.filter((o) => o.id.toLowerCase().includes(q) || (o.customer?.name || '').toLowerCase().includes(q) || (o.customer?.email || '').toLowerCase().includes(q))
  }
  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
})

function statusClass(status) {
  return 'status-' + String(status).replace(/\s+/g, '-')
}

function handleCancel(order) {
  if (!confirm(`Batalkan pesanan ${order.id}?`)) return
  const result = cancelOrder(order.id)
  if (result) toast.success('Pesanan dibatalkan.')
  else toast.error('Pesanan tidak bisa dibatalkan.')
}

function itemVariantLabel(item) {
  return item.variantLabel || [item.color ? 'Warna: ' + item.color : '', item.size ? 'Ukuran: ' + item.size : '', item.variant ? 'Varian: ' + item.variant : ''].filter(Boolean).join(' · ')
}

function reorder(order) {
  for (const item of order.items) {
    const options = {
      variantKey: item.variantKey || '',
      variantLabel: item.variantLabel || '',
      color: item.color || '',
      size: item.size || '',
      variant: item.variant || '',
      price: item.price,
      originalPrice: item.originalPrice,
      image: item.image || '',
      sku: item.sku || '',
    }
    const product = findProduct(item.productId)
    if (product) addToCart(product, item.qty || 1, options)
    else addToCart({ id: item.productId, name: item.name, brand: item.brand, category: item.category, price: item.price }, item.qty || 1, options)
  }
  toast.success('Produk ditambahkan ke keranjang.')
  router.push('/cart')
}

function printOrder(id) {
  const order = findOrder(id)
  if (!order) {
    toast.error('Pesanan tidak ditemukan.')
    return
  }
  printReceipt(buildOrderReceipt(order))
}

function toggleExpand(id) {
  expanded.value = expanded.value === id ? null : id
}

function findDetail(id) { return findOrder(id) }
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Pesanan' }]" />
      <div class="section-head">
        <div>
          <span class="kicker">Riwayat</span>
          <h1 style="margin: 0">Pesanan Saya</h1>
          <p class="muted" style="margin-top: 4px">{{ filtered.length }} pesanan</p>
        </div>
      </div>

      <div class="card card-pad mb-2">
        <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(170px,1fr)); gap: 12px">
          <div>
            <label class="label" for="o-search">Cari</label>
            <input id="o-search" v-model="search" class="input" placeholder="No. pesanan / nama / email" />
          </div>
          <div>
            <label class="label" for="o-status">Status</label>
            <select id="o-status" v-model="statusFilter" class="select">
              <option value="">Semua Status</option>
              <option v-for="s in ORDER_STATUSES" :key="s.key" :value="s.key">{{ s.key }}</option>
            </select>
          </div>
          <div v-if="auth.loggedIn && !isCustomer" style="display: flex; align-items: flex-end; padding-bottom: 10px">
            <label class="checkbox"><input v-model="mineOnly" type="checkbox" /> Hanya pesanan saya</label>
          </div>
        </div>
      </div>

      <div v-if="!filtered.length" class="empty-state card">
        <h3>Belum ada pesanan</h3>
        <p>Pesanan kamu akan muncul di sini setelah checkout.</p>
        <RouterLink class="btn btn-primary" to="/products">Belanja Sekarang</RouterLink>
      </div>

      <div v-else class="stack">
        <div v-for="order in filtered" :key="order.id" class="panel print-area" style="margin-bottom: 0" :class="{ 'animate-in': expanded === order.id }">
          <div class="flex-between flex-wrap" style="gap: 10px; cursor: pointer" @click="toggleExpand(order.id)">
            <div class="flex" style="gap: 12px; align-items: center; min-width: 0">
              <div class="order-thumbs">
                <div v-for="item in order.items.slice(0, 4)" :key="(item.variantKey || '') + item.productId + item.name" class="order-thumb" :title="item.name">
                  <ProductArt :category="item.category || 'smartphone'" :image="productImage(item)" :alt="item.name" />
                </div>
                <span v-if="order.items.length > 4" class="order-thumb-more">+{{ order.items.length - 4 }}</span>
              </div>
              <div style="min-width: 0">
                <b style="color: var(--ink); font-size: 14.5px">
                  {{ order.items[0]?.name || 'Pesanan' }}<span v-if="order.items.length > 1" class="muted" style="font-weight: 500"> +{{ order.items.length - 1 }} produk lain</span>
                </b>
                <div class="small muted">{{ formatDateTime(order.createdAt) }} · {{ order.items.length }} produk · {{ order.paymentMethod }}</div>
              </div>
            </div>
            <div class="flex flex-wrap" style="gap: 10px; align-items: center">
              <span class="order-status" :class="statusClass(order.status)">{{ order.status }}</span>
              <b style="color: var(--ink); font-size: 15px">{{ formatRupiah(order.totals?.grandTotal || 0) }}</b>
              <span class="muted">{{ expanded === order.id ? '▴' : '▾' }}</span>
            </div>
          </div>

          <div v-if="expanded === order.id" class="mt-2 animate-in">
            <div class="flex flex-wrap no-print" style="gap: 8px; margin-bottom: 12px">
              <RouterLink v-if="order.status === 'Menunggu Pembayaran' && isBankPaymentMethod(order.paymentMethod)" class="btn btn-primary btn-sm" :to="{ name: 'order-success', params: { id: order.id } }">Bayar Sekarang</RouterLink>
              <RouterLink class="btn btn-sm" :class="order.status === 'Menunggu Pembayaran' && isBankPaymentMethod(order.paymentMethod) ? '' : 'btn-primary'" :to="{ name: 'order-success', params: { id: order.id } }">Detail Pesanan</RouterLink>
              <button class="btn btn-sm" @click="reorder(order)">Pesan Lagi</button>
              <button class="btn btn-sm" @click="printOrder(order.id)">Cetak Nota</button>
              <button v-if="order.status === 'Menunggu Pembayaran' || order.status === 'Diproses' || order.status === 'Dikemas'" class="btn btn-sm btn-danger" @click="handleCancel(order)">Batalkan</button>
            </div>

            <div v-for="item in order.items" :key="(item.variantKey || '') + item.productId + item.name" class="flex" style="gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--border)">
              <div class="thumb" style="width: 42px; height: 42px; border-radius: 9px; background: var(--surface-2); border: 1px solid var(--border); display: grid; place-items: center; padding: 5px; flex: none">
                <ProductArt :category="item.category || 'smartphone'" :image="productImage(item)" :alt="item.name" />
              </div>
              <div style="flex: 1; min-width: 0">
                <div style="color: var(--ink); font-weight: 600; font-size: 13.5px">{{ item.name }}</div>
                <div v-if="itemVariantLabel(item)" class="small" style="margin-top: 2px; color: var(--ink); font-weight: 600">{{ itemVariantLabel(item) }}</div>
                <div class="small muted">{{ item.qty }} × {{ formatRupiah(item.price) }}</div>
              </div>
              <b style="font-size: 13.5px; color: var(--ink); flex: none">{{ formatRupiah(item.price * item.qty) }}</b>
            </div>

            <div class="grid grid-2 mt-2" style="gap: 14px">
              <div>
                <div class="small label">Pengiriman</div>
                <p class="small" style="margin: 4px 0"><b style="color: var(--ink)">{{ order.customer.name }}</b><br />{{ order.customer.address }}<br />{{ order.customer.city }} {{ order.customer.postalCode }}<br />{{ order.customer.phone }}</p>
                <p class="small muted">Metode: {{ shippingMethodNames[order.shippingMethod] || order.shippingMethod }}</p>
                <p v-if="order.shippingInfo?.courier" class="small muted">Kurir: {{ order.shippingInfo.courier }}</p>
                <p v-if="order.shippingInfo?.trackingNumber" class="small muted">No. Resi: {{ order.shippingInfo.trackingNumber }}</p>
              </div>
              <div>
                <div class="small label">Riwayat Status</div>
                <div v-for="(h, i) in (order.history || [])" :key="i" class="small" style="margin-top: 5px">
                  <span class="order-status" :class="statusClass(h.status)">{{ h.status }}</span>
                  <span class="muted" style="margin-left: 6px">{{ formatDateTime(h.at) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.order-thumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
}

.order-thumb {
  width: 46px;
  height: 46px;
  border-radius: 10px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  padding: 4px;
  overflow: hidden;
  flex: none;
}

.order-thumb-more {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  padding: 0 4px;
}

@media (max-width: 560px) {
  .order-thumb:nth-child(n + 3) {
    display: none;
  }
}
</style>
