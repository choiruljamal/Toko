<script setup>
import { ref, computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ProductArt from '../components/ProductArt.vue'
import ProductCard from '../components/ProductCard.vue'
import SectionHeader from '../components/SectionHeader.vue'
import Breadcrumb from '../components/Breadcrumb.vue'
import {
  cart, cartCount, cartItemKey, removeFromCart, updateQty, clearCart,
  cartTotals, applyVoucher, removeVoucher, shippingInfo, shippingMethods, setShippingMethod, clearVouchers, subtotal,
} from '../store/cart'
import { catalog, findProduct } from '../store/catalog'
import { claimedVouchers } from '../store/vouchers'
import { toast } from '../store/toasts'
import { formatRupiah, FREE_SHIPPING_THRESHOLD, productImage } from '../utils/format'

const router = useRouter()

const voucherInput = ref('')
const voucherMsg = ref('')
const voucherMsgType = ref('error')

function handleApply(code) {
  const result = applyVoucher(code ?? voucherInput.value)
  voucherMsg.value = result.msg
  voucherMsgType.value = result.ok ? 'success' : 'error'
  if (result.ok) {
    toast.success(result.msg)
    voucherInput.value = ''
  }
}

function handleRemoveVoucher(code) {
  removeVoucher(code)
  voucherMsg.value = ''
}

function itemOriginalTotal(item) {
  const original = Number(item.originalPrice) || Number(item.price) || 0
  return original * (Number(item.qty) || 0)
}

function itemTotal(item) {
  return (Number(item.price) || 0) * (Number(item.qty) || 0)
}

function itemSavings(item) {
  const original = Number(item.originalPrice) || Number(item.price) || 0
  const price = Number(item.price) || 0
  return original > price ? (original - price) * (Number(item.qty) || 0) : 0
}

function productLink(item) {
  return findProduct(item.productId) ? { name: 'product-detail', params: { id: item.productId } } : '/products'
}

function itemVariantLabel(item) {
  return item.variantLabel || [item.color ? 'Warna: ' + item.color : '', item.size ? 'Ukuran: ' + item.size : '', item.variant ? 'Varian: ' + item.variant : ''].filter(Boolean).join(' · ')
}

const inCartIds = computed(() => new Set(cart.items.map((i) => i.productId)))

const recommended = computed(() => {
  const discounted = catalog.products.filter((p) => (Number(p.originalPrice) || 0) > (Number(p.price) || 0) && !inCartIds.value.has(p.id))
  const rest = catalog.products.filter((p) => !inCartIds.value.has(p.id))
  return [...discounted, ...rest.filter((p) => !discounted.includes(p))].slice(0, 4)
})

function handleCheckout() {
  if (!cartCount.value) return
  router.push('/checkout')
}
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Keranjang' }]" />

      <div class="stepper">
        <div class="step done"><span class="num">1</span> Keranjang</div>
        <div class="line"></div>
        <div class="step"><span class="num">2</span> Checkout</div>
        <div class="line"></div>
        <div class="step"><span class="num">3</span> Selesai</div>
      </div>

      <div v-if="!cart.items.length" class="empty-state card">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="20" r="1.4" /><circle cx="18" cy="20" r="1.4" /><path d="M3 4h2l2.4 11h10.2L19 8H6" /></svg>
        <h3>Keranjang kamu kosong</h3>
        <p>Yuk pilih produk elektronik favoritmu. Ada banyak promo menarik!</p>
        <div class="flex" style="justify-content: center; gap: 10px; flex-wrap: wrap">
          <RouterLink class="btn btn-primary" to="/products">Belanja Sekarang</RouterLink>
          <RouterLink class="btn" to="/promo">Lihat Promo</RouterLink>
        </div>
      </div>

      <div v-else class="checkout-grid">
        <div>
          <div class="card" style="overflow: hidden">
            <div class="flex-between" style="padding: 14px 16px; border-bottom: 1px solid var(--border)">
              <b style="color: var(--ink); font-size: 14px">{{ cartCount }} produk di keranjang</b>
              <button class="btn btn-ghost btn-sm" style="color: var(--danger)" @click="clearCart(); clearVouchers()">Kosongkan</button>
            </div>

            <div v-for="item in cart.items" :key="cartItemKey(item)" class="cart-item">
              <div class="thumb"><ProductArt :category="item.category || 'smartphone'" :image="productImage(item)" :alt="item.name" /></div>
              <div>
                <RouterLink class="c-name" :to="productLink(item)">{{ item.name }}</RouterLink>
                <div class="c-meta">{{ item.brand }} · {{ item.category }}</div>
                <div v-if="itemVariantLabel(item)" class="c-meta" style="margin-top: 3px; color: var(--ink); font-weight: 700">{{ itemVariantLabel(item) }}</div>
                <div v-if="item.sku" class="c-meta">SKU: {{ item.sku }}</div>
                <div class="flex flex-wrap" style="gap: 8px; margin-top: 6px; align-items: baseline">
                  <span class="price" style="font-size: 14.5px">{{ formatRupiah(item.price) }}</span>
                  <span v-if="(item.originalPrice || 0) > item.price" class="price-old">{{ formatRupiah(item.originalPrice) }}</span>
                </div>
                <div v-if="itemSavings(item)" class="price-save">Hemat {{ formatRupiah(itemSavings(item)) }}</div>
              </div>
              <div class="cart-side">
                <span class="qty-stepper">
                  <button type="button" aria-label="Kurangi" @click="updateQty(cartItemKey(item), Math.max(1, item.qty - 1))">−</button>
                  <input :value="item.qty" type="number" min="1" aria-label="Jumlah" @change="updateQty(cartItemKey(item), $event.target.value)" />
                  <button type="button" aria-label="Tambah" @click="updateQty(cartItemKey(item), item.qty + 1)">+</button>
                </span>
                <b style="font-size: 14px; color: var(--ink)">{{ formatRupiah(itemTotal(item)) }}</b>
                <span v-if="itemSavings(item)" class="small muted">Asal {{ formatRupiah(itemOriginalTotal(item)) }}</span>
                <button class="btn btn-ghost btn-sm" style="color: var(--danger); padding: 4px 10px" @click="removeFromCart(cartItemKey(item))">Hapus</button>
              </div>
            </div>
          </div>

          <RouterLink class="btn mt-2" to="/products">← Lanjut Belanja</RouterLink>

          <section class="mt-3">
            <SectionHeader kicker="Rekomendasi" title="Kamu Mungkin Suka" />
            <div class="grid grid-4">
              <ProductCard v-for="p in recommended" :key="p.id" :product="p" />
            </div>
          </section>
        </div>

        <aside class="card card-pad" style="position: sticky; top: 88px">
          <h3>Ringkasan Pesanan</h3>

          <div class="field mt-2">
            <label class="label" for="voucher">Kode Voucher / Diskon</label>
            <div class="flex" style="gap: 8px">
              <input id="voucher" v-model="voucherInput" class="input" placeholder="Contoh: HEMAT10" @keyup.enter="handleApply(voucherInput)" />
              <button class="btn btn-primary btn-sm" @click="handleApply(voucherInput)">Pakai</button>
            </div>
            <div v-if="voucherMsg" class="hint" :style="{ color: voucherMsgType === 'success' ? 'var(--success)' : 'var(--danger)' }">{{ voucherMsg }}</div>
          </div>

          <div v-if="claimedVouchers.codes.length" class="mb-2">
            <span class="small label">Voucher kamu:</span>
            <div class="tag-list">
              <button v-for="c in claimedVouchers.codes" :key="c" class="voucher-chip" @click="handleApply(c)">{{ c }}</button>
            </div>
          </div>

          <div v-if="cart.vouchers.length" class="mb-2">
            <span class="small label">Voucher diterapkan:</span>
            <div class="tag-list">
              <span v-for="c in cart.vouchers" :key="c" class="voucher-chip">
                {{ c }} <button @click="handleRemoveVoucher(c)">×</button>
              </span>
            </div>
          </div>

          <div v-if="cartTotals.bundleDiscount > 0" class="badge badge-success mb-2" style="margin-bottom: 12px">Paket Audio aktif, hemat {{ formatRupiah(cartTotals.bundleDiscount) }}</div>

          <div class="field">
            <label class="label" for="shipping-method">Metode Pengiriman</label>
            <div v-for="m in shippingMethods" :key="m.key" class="ship-option" :class="{ selected: cart.shippingMethod === m.key }" @click="setShippingMethod(m.key)">
              <span><b>{{ m.name }}</b><small>{{ m.desc }}</small></span>
              <span class="price" style="font-size: 13px">
                {{ shippingInfo.free ? 'Gratis' : formatRupiah(m.cost) }}
              </span>
            </div>
          </div>

          <div v-if="!cartTotals.shippingFree" class="mb-2">
            <div class="small muted" style="margin-bottom: 5px">Gratis ongkir kurang {{ formatRupiah(shippingInfo.remainingForFree) }}</div>
            <div style="height: 7px; border-radius: 999px; background: var(--surface-2); overflow: hidden">
              <div style="height: 100%; background: var(--success); border-radius: 999px; transition: width .4s ease" :style="{ width: Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100) + '%' }"></div>
            </div>
          </div>

          <div class="summary-row"><span>Subtotal</span><b>{{ formatRupiah(cartTotals.subtotal) }}</b></div>
          <div v-if="cartTotals.productSavings" class="summary-row"><span>Diskon produk</span><b style="color: var(--success)">−{{ formatRupiah(cartTotals.productSavings) }}</b></div>
          <div v-if="cartTotals.voucherDiscount" class="summary-row"><span>Voucher</span><b style="color: var(--success)">−{{ formatRupiah(cartTotals.voucherDiscount) }}</b></div>
          <div v-if="cartTotals.bundleDiscount" class="summary-row"><span>Diskon bundling</span><b style="color: var(--success)">−{{ formatRupiah(cartTotals.bundleDiscount) }}</b></div>
          <div class="summary-row">
            <span>Ongkir</span>
            <b v-if="cartTotals.shippingFree" style="color: var(--success)">Gratis</b>
            <b v-else>{{ formatRupiah(cartTotals.shipping) }}</b>
          </div>
          <div v-if="cartTotals.shippingSaved" class="summary-row"><span>Hemat ongkir</span><b style="color: var(--success)">−{{ formatRupiah(cartTotals.shippingSaved) }}</b></div>

          <div class="summary-row total"><span>Total</span><b>{{ formatRupiah(cartTotals.grandTotal) }}</b></div>
          <div v-if="cartTotals.savings > 0" class="summary-row"><span class="save" style="width:100%; text-align:center">Kamu hemat total {{ formatRupiah(cartTotals.savings) }}!</span></div>

          <button class="btn btn-primary btn-block btn-lg mt-2" @click="handleCheckout">Checkout →</button>
          <p class="small muted center mt-1">Bayar aman · Produk original · Garansi resmi</p>
        </aside>
      </div>
    </div>
  </div>
</template>
