<script setup>
import { computed } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import ProductArt from '../components/ProductArt.vue'
import QrisCodeCard from '../components/QrisCodeCard.vue'
import { findOrder, ORDER_FLOW, payOrder, isBankPaymentMethod } from '../store/orders'
import { addToCart } from '../store/cart'
import { findProduct } from '../store/catalog'
import { toast } from '../store/toasts'
import { buildOrderReceipt, printReceipt } from '../store/receipt'
import { formatRupiah, formatDateTime, productImage } from '../utils/format'

const route = useRoute()
const router = useRouter()

const order = computed(() => findOrder(route.params.id))
const isBankTransfer = computed(() => isBankPaymentMethod(order.value?.paymentMethod))
const canPayBank = computed(() => order.value?.status === 'Menunggu Pembayaran' && isBankTransfer.value)
const bankPaid = computed(
  () => !!order.value && isBankTransfer.value && !['Menunggu Pembayaran', 'Dibatalkan'].includes(order.value.status),
)

const shippingMethodNames = { regular: 'Reguler', express: 'Express', sameday: 'Same Day' }

const timelineSteps = ['Menunggu Pembayaran', 'Dibayar / Diproses', 'Dikemas', 'Dikirim', 'Selesai']

const currentStep = computed(() => {
  if (!order.value) return 0
  if (order.value.status === 'Dibatalkan') return -1
  if (order.value.status === 'Menunggu Pembayaran') return 0
  if (order.value.status === 'Dibayar' || order.value.status === 'Diproses') return 1
  if (order.value.status === 'Dikemas') return 2
  if (order.value.status === 'Dikirim') return 3
  if (order.value.status === 'Selesai') return timelineSteps.length
  return 0
})

function payBank() {
  if (!order.value || !canPayBank.value) return
  payOrder(order.value.id)
  toast.success('Pembayaran berhasil! Pesanan otomatis masuk tahap Dikemas.')
}

const paymentInstructions = computed(() => {
  if (!order.value) return { title: '', steps: [], detail: [] }
  const amount = formatRupiah(order.value.totals?.grandTotal || 0)
  const id = order.value.id
  switch (order.value.paymentMethod) {
    case 'Virtual Account':
      return {
        title: 'Pembayaran Virtual Account',
        detail: [
          ['Bank', 'BCA Virtual Account'],
          ['Nomor VA', '8808' + String(Math.abs(hash(id)) % 1000000000).padStart(9, '0')],
          ['Atas Nama', 'Jamal Elektronik Store'],
          ['Jumlah', amount],
          ['Batas Waktu', '24 jam'],
        ],
        steps: ['Buka mobile banking / ATM bank pilihan.', 'Pilih menu Transfer > Virtual Account.', 'Masukkan nomor VA dan periksa tagihan.', 'Klik "Saya Sudah Bayar" di halaman ini. Pesanan otomatis masuk tahap Dikemas.'],
      }
    case 'Transfer Bank':
      return {
        title: 'Pembayaran Transfer Bank',
        detail: [
          ['Bank', 'BCA 0123456789 a.n. Jamal Elektronik Store'],
          ['Bank', 'Mandiri 1260001234567 a.n. Jamal Elektronik Store'],
          ['Jumlah', amount + ' (transfer sesuai nominal)'],
          ['Kode Unik', String(Math.abs(hash(id)) % 900 + 100)],
          ['Batas Waktu', '24 jam'],
        ],
        steps: ['Transfer sesuai nominal ke salah satu rekening.', 'Simpan bukti transfer.', 'Klik "Saya Sudah Bayar" di halaman ini.', 'Pesanan otomatis masuk tahap Dikemas tanpa perlu konfirmasi admin.'],
      }
    case 'E-Wallet':
      return {
        title: 'Pembayaran E-Wallet',
        detail: [['Provider', 'DANA / OVO / GoPay / ShopeePay'], ['Jumlah', amount], ['Merchant', 'Jamal Elektronik Store'], ['Batas Waktu', '24 jam']],
        steps: ['Buka aplikasi e-wallet kamu.', 'Scan QRIS / ikuti tautan pembayaran.', 'Periksa nominal dan konfirmasi.', 'Pesanan diproses setelah pembayaran berhasil.'],
      }
    case 'QRIS':
      return {
        title: 'Pembayaran QRIS',
        detail: [['Jumlah', amount], ['Merchant', 'Jamal Elektronik Store'], ['Batas Waktu', '24 jam']],
        steps: ['Buka aplikasi apa pun yang mendukung QRIS.', 'Scan kode QRIS merchant.', 'Periksa nominal dan konfirmasi.', 'Pesanan diproses setelah pembayaran berhasil.'],
      }
    case 'Kartu Kredit':
      return {
        title: 'Pembayaran Kartu Kredit / Debit',
        detail: [['Jumlah', amount], ['Keamanan', '3D Secure'], ['Provider', 'Visa / Mastercard / JCB']],
        steps: ['Masukkan detail kartu di halaman pembayaran aman.', 'Selesaikan verifikasi 3D Secure.', 'Tunggu konfirmasi pembayaran.'],
      }
    case 'Cicilan 0%':
      return {
        title: 'Pembayaran Cicilan 0%',
        detail: [['Jumlah Total', amount], ['Tenor', '3 / 6 / 12 bulan'], ['Bunga', '0%']],
        steps: ['Pilih tenor cicilan di halaman pembayaran.', 'Selesaikan verifikasi kartu.', 'Cicilan otomatis dipotong sesuai tenor.'],
      }
    case 'COD':
      return {
        title: 'Pembayaran COD (Bayar di Tempat)',
        detail: [['Jumlah', amount], ['Pembayaran', 'Tunai ke kurir']],
        steps: ['Pesanan diproses untuk pengiriman.', 'Siapkan uang pas saat kurir tiba.', 'Periksa produk sebelum membayar.'],
      }
    default:
      return { title: 'Pembayaran', detail: [], steps: [] }
  }
})

function hash(s) { return String(s).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) }

function itemVariantLabel(item) {
  return item.variantLabel || [item.color ? 'Warna: ' + item.color : '', item.size ? 'Ukuran: ' + item.size : '', item.variant ? 'Varian: ' + item.variant : ''].filter(Boolean).join(' · ')
}

function reorder() {
  if (!order.value) return
  for (const item of order.value.items) {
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
    else {
      addToCart({ id: item.productId, name: item.name, brand: item.brand, category: item.category, price: item.price, originalPrice: item.originalPrice }, item.qty || 1, options)
    }
  }
  toast.success('Produk ditambahkan ke keranjang.')
  router.push('/cart')
}

function printOrder() {
  if (!order.value) return
  printReceipt(buildOrderReceipt(order.value))
}
</script>

<template>
  <div class="section">
    <div class="container" style="max-width: 950px">
      <div v-if="!order" class="empty-state card">
        <h3>Pesanan tidak ditemukan</h3>
        <p>Nomor pesanan tidak dikenali.</p>
        <RouterLink class="btn btn-primary" to="/orders">Riwayat Pesanan</RouterLink>
      </div>

      <div v-else class="print-area">
        <div class="center" style="margin-bottom: 26px">
          <div style="width: 64px; height: 64px; border-radius: 50%; background: var(--success-light); color: var(--success); display: grid; place-items: center; margin: 0 auto 14px">
            <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 5 5L19 7" /></svg>
          </div>
          <h1 style="font-size: 26px; margin-bottom: 4px">Pesanan Berhasil Dibuat!</h1>
          <p class="muted">Terima kasih, {{ order.customer.name }}. Nomor pesanan kamu:</p>
          <div style="font-size: 20px; font-weight: 800; color: var(--primary); letter-spacing: .04em; margin-top: 6px">{{ order.id }}</div>
          <p class="small muted mt-1">{{ formatDateTime(order.createdAt) }}</p>
          <p class="small muted">Konfirmasi juga dikirim ke {{ order.customer.email }}</p>
        </div>

        <div class="stepper">
          <template v-if="order.status === 'Dibatalkan'">
            <span class="badge badge-danger">Pesanan Dibatalkan</span>
          </template>
          <template v-else>
            <div v-for="(s, i) in timelineSteps" :key="s" style="display: contents">
              <div class="step" :class="{ done: i < currentStep, active: i === currentStep }"><span class="num"><svg v-if="i < currentStep" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 5 5L19 7" /></svg><template v-else>{{ i + 1 }}</template></span> {{ s }}</div>
              <div v-if="i < timelineSteps.length - 1" class="line" :class="{ done: i < currentStep }"></div>
            </div>
          </template>
        </div>

        <div class="checkout-grid">
          <div>
            <div class="panel">
              <h3>Instruksi Pembayaran</h3>
              <p class="panel-sub">{{ paymentInstructions.title }}</p>
              <table v-if="paymentInstructions.detail.length" class="spec-table">
                <tbody>
                  <tr v-for="([label, value], i) in paymentInstructions.detail" :key="i"><td>{{ label }}</td><td>{{ value }}</td></tr>
                </tbody>
              </table>
              <QrisCodeCard
                v-if="order.paymentMethod === 'QRIS'"
                :amount="order.totals?.grandTotal || 0"
                :reference="order.id"
              />
              <ol v-if="!bankPaid && paymentInstructions.steps.length" style="margin: 12px 0 0; padding-left: 18px; font-size: 13.5px; color: var(--muted)">
                <li v-for="(s, i) in paymentInstructions.steps" :key="i" style="margin-bottom: 5px">{{ s }}</li>
              </ol>
              <div v-if="canPayBank" style="margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--border)">
                <p class="small muted" style="margin-bottom: 10px">Sudah transfer lewat bank? Klik tombol di bawah untuk konfirmasi pembayaran otomatis. Pesanan akan langsung berstatus <b>Dikemas</b>.</p>
                <button type="button" class="btn btn-primary btn-block" @click="payBank">Saya Sudah Bayar</button>
              </div>
              <div v-else-if="bankPaid" style="margin-top: 14px; padding: 10px 12px; border-radius: 10px; background: var(--success-light); color: var(--success); font-size: 13px; font-weight: 700">
                Pembayaran bank berhasil dikonfirmasi. Pesanan otomatis masuk tahap Dikemas.
              </div>
            </div>

            <div class="panel">
              <h3>Produk Dipesan</h3>
              <div v-for="item in order.items" :key="(item.variantKey || '') + item.productId + item.name" class="flex" style="gap: 10px; padding: 9px 0; border-bottom: 1px solid var(--border); last-child: border: none">
                <div class="thumb" style="width: 44px; height: 44px; border-radius: 9px; background: var(--surface-2); border: 1px solid var(--border); display: grid; place-items: center; padding: 5px; flex: none">
                  <ProductArt :category="item.category || 'smartphone'" :image="productImage(item)" :alt="item.name" />
                </div>
                <div style="flex: 1; min-width: 0">
                  <div style="color: var(--ink); font-weight: 600; font-size: 13.5px">{{ item.name }}</div>
                  <div v-if="itemVariantLabel(item)" class="small" style="margin-top: 2px; color: var(--ink); font-weight: 600">{{ itemVariantLabel(item) }}</div>
                  <div class="small muted">{{ item.qty }} × {{ formatRupiah(item.price) }}</div>
                </div>
                <b style="font-size: 13.5px; color: var(--ink); flex: none">{{ formatRupiah(item.price * item.qty) }}</b>
              </div>
            </div>

            <div class="panel">
              <h3>Riwayat Status</h3>
              <div v-for="(h, i) in (order.history || [])" :key="i" class="flex-between" style="padding: 8px 0; border-bottom: 1px solid var(--border); font-size: 13px">
                <span><span class="order-status" :class="'status-' + String(h.status).replace(/\s+/g, '-')">{{ h.status }}</span></span>
                <span class="muted">{{ formatDateTime(h.at) }}</span>
              </div>
            </div>
          </div>

          <div>
            <div class="card card-pad" style="margin-bottom: 24px">
              <h3>Ringkasan Biaya</h3>
              <div class="summary-row"><span>Subtotal</span><b>{{ formatRupiah(order.totals?.subtotal || 0) }}</b></div>
              <div v-if="order.totals?.productSavings" class="summary-row"><span>Diskon produk</span><b style="color: var(--success)">−{{ formatRupiah(order.totals.productSavings) }}</b></div>
              <div v-if="order.totals?.voucherDiscount" class="summary-row"><span>Voucher</span><b style="color: var(--success)">−{{ formatRupiah(order.totals.voucherDiscount) }}</b></div>
              <div v-if="order.totals?.bundleDiscount" class="summary-row"><span>Diskon bundling</span><b style="color: var(--success)">−{{ formatRupiah(order.totals.bundleDiscount) }}</b></div>
              <div class="summary-row"><span>Ongkir</span><b v-if="order.totals?.shippingFree" style="color: var(--success)">Gratis</b><b v-else>{{ formatRupiah(order.totals?.shipping || 0) }}</b></div>
              <div class="summary-row total"><span>Total</span><b>{{ formatRupiah(order.totals?.grandTotal || 0) }}</b></div>
              <div v-if="order.totals?.savings" class="summary-row"><span class="save" style="width:100%; text-align:center">Kamu hemat {{ formatRupiah(order.totals.savings) }}</span></div>
            </div>

            <div class="card card-pad" style="margin-bottom: 24px">
              <h3>Data Pengiriman</h3>
              <p style="margin-top: 8px; font-size: 13.5px; margin-bottom: 4px"><b style="color: var(--ink)">{{ order.customer.name }}</b></p>
              <p class="small muted">{{ order.customer.phone }} · {{ order.customer.email }}</p>
              <p class="small" style="margin-top: 8px; color: var(--ink-soft)">{{ order.customer.address }}<br />{{ order.customer.city }}{{ order.customer.province ? ', ' + order.customer.province : '' }} {{ order.customer.postalCode }}</p>
              <p v-if="order.customer.note" class="small muted mt-1">Catatan: {{ order.customer.note }}</p>
              <p class="small mt-1"><b>Metode kirim:</b> {{ shippingMethodNames[order.shippingMethod] || order.shippingMethod }}</p>
              <p class="small"><b>Pembayaran:</b> {{ order.paymentMethod }}</p>
              <p v-if="order.shippingInfo?.courier" class="small"><b>Kurir:</b> {{ order.shippingInfo.courier }}</p>
              <p v-if="order.shippingInfo?.trackingNumber" class="small"><b>No. Resi:</b> {{ order.shippingInfo.trackingNumber }}</p>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap no-print" style="justify-content: center; gap: 12px; margin-top: 10px">
          <RouterLink class="btn btn-primary" to="/products">Lanjut Belanja</RouterLink>
          <RouterLink class="btn" to="/orders">Riwayat Pesanan</RouterLink>
          <button class="btn" @click="reorder">Pesan Lagi</button>
          <button class="btn btn-ghost" @click="printOrder">Cetak Nota / Simpan PDF</button>
        </div>
      </div>
    </div>
  </div>
</template>
