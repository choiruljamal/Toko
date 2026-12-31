<script setup>
import { reactive, ref, computed, onMounted } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import ProductArt from '../components/ProductArt.vue'
import Breadcrumb from '../components/Breadcrumb.vue'
import QrisCodeCard from '../components/QrisCodeCard.vue'
import {
  cart, cartCount, cartItemKey, cartTotals, shippingMethods, setShippingMethod, clearCart, clearVouchers,
  appliedPromos, shippingInfo, removeVoucher, applyVoucher, addToCart, updateQty, removeFromCart,
} from '../store/cart'
import { findProduct } from '../store/catalog'
import { claimedVouchers } from '../store/vouchers'
import { createOrder, PAYMENT_METHODS, isBankPaymentMethod } from '../store/orders'
import { auth } from '../store/auth'
import { toast } from '../store/toasts'
import { formatRupiah, productImage } from '../utils/format'

const route = useRoute()
const router = useRouter()

const customer = reactive({
  name: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  province: '',
  postalCode: '',
  note: '',
})

const paymentMethod = ref('Virtual Account')
const errors = ref({})
const submitting = ref(false)
const bankPaymentSelected = computed(() => isBankPaymentMethod(paymentMethod.value))

function firstOptionName(entry) {
  if (!entry) return ''
  if (typeof entry === 'string') return entry
  return String(entry?.name || entry?.label || entry?.value || entry?.title || entry?.color || '').trim()
}

onMounted(() => {
  if (auth.loggedIn) {
    customer.name = auth.name || ''
    customer.email = auth.email || ''
    customer.phone = auth.phone || ''
  }
  const buyId = typeof route.query.buy === 'string' ? route.query.buy : ''
  if (buyId) {
    const product = findProduct(buyId)
    if (product) {
      const color = firstOptionName(product.colors?.[0])
      const variant = firstOptionName(product.variants?.[0])
      addToCart(product, 1, { color, variant, image: productImage(product) })
    }
    router.replace('/checkout')
  }
})

const shippingMethodKey = computed({
  get: () => cart.shippingMethod,
  set: (v) => setShippingMethod(v),
})

function itemVariantLabel(item) {
  return item.variantLabel || [item.color ? 'Warna: ' + item.color : '', item.size ? 'Ukuran: ' + item.size : '', item.variant ? 'Varian: ' + item.variant : ''].filter(Boolean).join(' · ')
}

function paymentIcon(key) {
  if (key === 'E-Wallet' || key === 'QRIS' || key === 'COD') return 'wallet'
  if (key.includes('Kartu') || key.includes('Cicilan')) return 'card'
  return 'bank'
}

function validate() {
  const e = {}
  if (!customer.name.trim()) e.name = 'Nama penerima wajib diisi.'
  if (!customer.email.trim()) e.email = 'Email wajib diisi.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim())) e.email = 'Format email tidak valid.'
  if (!customer.phone.trim()) e.phone = 'Nomor telepon wajib diisi.'
  if (!customer.address.trim()) e.address = 'Alamat wajib diisi.'
  if (!customer.city.trim()) e.city = 'Kota wajib diisi.'
  if (!customer.postalCode.trim()) e.postalCode = 'Kode pos wajib diisi.'
  errors.value = e
  return Object.keys(e).length === 0
}

function placeOrder() {
  if (submitting.value) return
  if (!cartCount.value) {
    toast.error('Keranjang kosong.')
    router.push('/cart')
    return
  }
  if (!validate()) {
    toast.error('Periksa kembali data checkout.')
    return
  }
  submitting.value = true
  try {
    const items = cart.items.map((i) => ({ ...i }))
    const order = createOrder({
      customer: { ...customer, name: customer.name.trim(), email: customer.email.trim() },
      shippingMethod: cart.shippingMethod,
      paymentMethod: paymentMethod.value,
      items,
      totals: { ...cartTotals.value },
      note: customer.note,
      userEmail: auth.loggedIn ? auth.email : customer.email.trim(),
      userName: auth.loggedIn ? auth.name : customer.name.trim(),
    })
    clearCart()
    clearVouchers()
    toast.success('Pesanan berhasil dibuat! Nomor pesanan ' + order.id)
    router.push({ name: 'order-success', params: { id: order.id } })
  } finally {
    submitting.value = false
  }
}

function applyClaimed(code) {
  const result = applyVoucher(code)
  toast[result.ok ? 'success' : 'warn'](result.msg)
}
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Keranjang', to: '/cart' }, { label: 'Checkout' }]" />

      <div class="stepper">
        <div class="step done"><span class="num"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3"><path d="m5 12 5 5L19 7" /></svg></span> Keranjang</div>
        <div class="line done"></div>
        <div class="step active"><span class="num">2</span> Checkout</div>
        <div class="line"></div>
        <div class="step"><span class="num">3</span> Selesai</div>
      </div>

      <div v-if="!cart.items.length" class="empty-state card">
        <h3>Keranjang kosong</h3>
        <p>Tambahkan produk dulu sebelum checkout.</p>
        <RouterLink class="btn btn-primary" to="/products">Belanja Sekarang</RouterLink>
      </div>

      <form v-else class="checkout-grid" @submit.prevent="placeOrder">
        <div>
          <div class="panel">
            <h3>Data Pengiriman</h3>
            <p class="panel-sub">Isi data penerima pesanan dengan benar.</p>

            <div class="grid grid-2" style="gap: 12px">
              <div class="field">
                <label class="label" for="c-name">Nama Penerima <span class="req">*</span></label>
                <input id="c-name" v-model="customer.name" class="input" :class="{ invalid: errors.name }" placeholder="Nama lengkap" />
                <div v-if="errors.name" class="error">{{ errors.name }}</div>
              </div>
              <div class="field">
                <label class="label" for="c-phone">Nomor Telepon <span class="req">*</span></label>
                <input id="c-phone" v-model="customer.phone" class="input" :class="{ invalid: errors.phone }" placeholder="08xxxxxxxxxx" />
                <div v-if="errors.phone" class="error">{{ errors.phone }}</div>
              </div>
              <div class="field" style="grid-column: 1 / -1">
                <label class="label" for="c-email">Email <span class="req">*</span></label>
                <input id="c-email" v-model="customer.email" type="email" class="input" :class="{ invalid: errors.email }" placeholder="nama@email.com" />
                <div v-if="errors.email" class="error">{{ errors.email }}</div>
              </div>
              <div class="field" style="grid-column: 1 / -1">
                <label class="label" for="c-address">Alamat Lengkap <span class="req">*</span></label>
                <textarea id="c-address" v-model="customer.address" class="textarea" rows="2" :class="{ invalid: errors.address }" placeholder="Jalan, nomor rumah, RT/RW, kelurahan, kecamatan"></textarea>
                <div v-if="errors.address" class="error">{{ errors.address }}</div>
              </div>
              <div class="field">
                <label class="label" for="c-city">Kota <span class="req">*</span></label>
                <input id="c-city" v-model="customer.city" class="input" :class="{ invalid: errors.city }" placeholder="Bandung" />
                <div v-if="errors.city" class="error">{{ errors.city }}</div>
              </div>
              <div class="field">
                <label class="label" for="c-province">Provinsi</label>
                <input id="c-province" v-model="customer.province" class="input" placeholder="Jawa Barat" />
              </div>
              <div class="field">
                <label class="label" for="c-postal">Kode Pos <span class="req">*</span></label>
                <input id="c-postal" v-model="customer.postalCode" class="input" :class="{ invalid: errors.postalCode }" placeholder="40111" />
                <div v-if="errors.postalCode" class="error">{{ errors.postalCode }}</div>
              </div>
              <div class="field">
                <label class="label" for="c-note">Catatan Pengiriman</label>
                <input id="c-note" v-model="customer.note" class="input" placeholder="Opsional" />
              </div>
            </div>
          </div>

          <div class="panel">
            <h3>Metode Pengiriman</h3>
            <div class="mt-1">
              <label v-for="m in shippingMethods" :key="m.key" class="ship-option" :class="{ selected: shippingMethodKey === m.key }">
                <span style="display: flex; align-items: center; gap: 10px">
                  <input v-model="shippingMethodKey" type="radio" :value="m.key" name="shipping" />
                  <span><b>{{ m.name }}</b><small>{{ m.desc }}</small></span>
                </span>
                <span class="price" style="font-size: 13px">
                  {{ shippingInfo.free ? 'Gratis' : formatRupiah(m.cost) }}
                </span>
              </label>
            </div>
          </div>

          <div class="panel">
            <h3>Metode Pembayaran</h3>
            <div class="mt-1">
              <label v-for="m in PAYMENT_METHODS" :key="m.key" class="payment-option" :class="{ selected: paymentMethod === m.key }">
                <input v-model="paymentMethod" type="radio" :value="m.key" name="payment" />
                <span class="p-ico">
                  <svg v-if="paymentIcon(m.key) === 'wallet'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M16 14h2" /></svg>
                  <svg v-else-if="paymentIcon(m.key) === 'card'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h4" /></svg>
                  <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6" /></svg>
                </span>
                <span style="flex: 1"><b>{{ m.key }}</b><small>{{ m.desc }}</small></span>
              </label>

              <QrisCodeCard v-if="paymentMethod === 'QRIS'" :amount="cartTotals.grandTotal" />
              <div v-if="bankPaymentSelected" class="hint" style="margin-top: 8px">
                Pembayaran lewat bank diproses otomatis: setelah kamu menekan tombol <b>Saya Sudah Bayar</b> di halaman pesanan, pesanan langsung masuk tahap <b>Dikemas</b> tanpa perlu dikonfirmasi admin.
              </div>
            </div>
          </div>

          <div class="panel">
            <h3>Voucher & Diskon</h3>
            <div v-if="appliedPromos.length" class="tag-list mb-2">
              <span v-for="p in appliedPromos" :key="p.id" class="voucher-chip">
                {{ p.code }} <button type="button" @click="removeVoucher(p.code)">×</button>
              </span>
            </div>
            <div v-if="claimedVouchers.codes.length" class="flex flex-wrap gap-sm mb-2">
              <button v-for="c in claimedVouchers.codes" :key="c" type="button" class="voucher-chip" @click="applyClaimed(c)">{{ c }}</button>
            </div>
            <RouterLink class="btn btn-sm" to="/promo">Klaim Voucher Lain</RouterLink>
          </div>
        </div>

        <aside class="card card-pad" style="position: sticky; top: 88px">
          <h3>Ringkasan Pesanan</h3>

          <div style="margin: 12px 0; max-height: 320px; overflow-y: auto">
            <div v-for="item in cart.items" :key="cartItemKey(item)" class="flex" style="gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--border)">
              <div class="thumb" style="width: 46px; height: 46px; border-radius: 9px; background: var(--surface-2); border: 1px solid var(--border); display: grid; place-items: center; padding: 5px; flex: none">
                <ProductArt :category="item.category || 'smartphone'" :image="productImage(item)" :alt="item.name" />
              </div>
              <div style="flex: 1; min-width: 0">
                <div style="color: var(--ink); font-weight: 600; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ item.name }}</div>
                <div v-if="itemVariantLabel(item)" class="small" style="margin-top: 2px; color: var(--ink); font-weight: 600">{{ itemVariantLabel(item) }}</div>
                <div class="flex" style="gap: 6px; margin-top: 4px">
                  <button type="button" class="btn btn-sm" style="padding: 2px 7px; font-size: 11px" @click="item.qty > 1 ? updateQty(cartItemKey(item), item.qty - 1) : removeFromCart(cartItemKey(item))">−</button>
                  <span class="small muted">{{ item.qty }} × {{ formatRupiah(item.price) }}</span>
                  <button type="button" class="btn btn-sm" style="padding: 2px 7px; font-size: 11px" @click="updateQty(cartItemKey(item), item.qty + 1)">+</button>
                </div>
              </div>
              <b style="font-size: 13px; color: var(--ink); flex: none">{{ formatRupiah(item.price * item.qty) }}</b>
            </div>
          </div>

          <div class="summary-row"><span>Subtotal</span><b>{{ formatRupiah(cartTotals.subtotal) }}</b></div>
          <div v-if="cartTotals.productSavings" class="summary-row"><span>Diskon produk</span><b style="color: var(--success)">−{{ formatRupiah(cartTotals.productSavings) }}</b></div>
          <div v-if="cartTotals.voucherDiscount" class="summary-row"><span>Voucher</span><b style="color: var(--success)">−{{ formatRupiah(cartTotals.voucherDiscount) }}</b></div>
          <div v-if="cartTotals.bundleDiscount" class="summary-row"><span>Diskon bundling</span><b style="color: var(--success)">−{{ formatRupiah(cartTotals.bundleDiscount) }}</b></div>
          <div class="summary-row"><span>Ongkir</span><b v-if="cartTotals.shippingFree" style="color: var(--success)">Gratis</b><b v-else>{{ formatRupiah(cartTotals.shipping) }}</b></div>
          <div class="summary-row total"><span>Total</span><b>{{ formatRupiah(cartTotals.grandTotal) }}</b></div>
          <div v-if="cartTotals.savings > 0" class="summary-row"><span class="save" style="width:100%; text-align:center">Kamu hemat {{ formatRupiah(cartTotals.savings) }}</span></div>

          <button type="submit" class="btn btn-primary btn-block btn-lg mt-2" :disabled="submitting">
            {{ submitting ? 'Memproses...' : 'Buat Pesanan' }}
          </button>
          <p class="small muted center mt-1">Dengan memesan, kamu menyetujui syarat & ketentuan Jamal Elektronik Store.</p>
        </aside>
      </form>
    </div>
  </div>
</template>
