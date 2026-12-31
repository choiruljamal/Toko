<script setup>
import { computed } from 'vue'
import { receiptPrint } from '../store/receipt'
import { STORE_NAME, STORE_ADDRESS, STORE_PHONE, formatRupiah, formatDateTime } from '../utils/format'

const r = computed(() => receiptPrint.data)
const t = computed(() => r.value?.totals || {})
const hasShippingRow = computed(() => t.value.shippingFree || t.value.shipping > 0)
</script>

<template>
  <Teleport to="body">
    <div v-if="receiptPrint.active && r" class="receipt-sheet">
      <div class="receipt-head">
        <div class="receipt-store">{{ STORE_NAME }}</div>
        <div class="receipt-addr">{{ STORE_ADDRESS }}</div>
        <div class="receipt-addr">Telp: {{ STORE_PHONE }}</div>
        <div class="receipt-doc-title">{{ r.title || 'Nota Pembayaran' }}</div>
      </div>

      <div class="receipt-meta">
        <div class="receipt-meta-row"><span>No. Nota</span><b>{{ r.number }}</b></div>
        <div class="receipt-meta-row"><span>Tanggal</span><span>{{ formatDateTime(r.date) }}</span></div>
        <div class="receipt-meta-row"><span>Pelanggan</span><span>{{ r.customer?.name || '-' }}</span></div>
        <div v-if="r.cashier" class="receipt-meta-row"><span>Kasir</span><span>{{ r.cashier }}</span></div>
        <div class="receipt-meta-row"><span>Metode Pembayaran</span><b>{{ r.paymentMethod || '-' }}</b></div>
        <div class="receipt-meta-row"><span>Status Pembayaran</span><b>{{ r.paymentStatus || 'Lunas' }}</b></div>
      </div>

      <table class="receipt-items">
        <thead>
          <tr>
            <th>Produk</th>
            <th class="r">Qty</th>
            <th class="r">Harga</th>
            <th class="r">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(it, i) in r.items || []" :key="i">
            <td>
              {{ it.name }}
              <div v-if="it.variant" class="receipt-variant">{{ it.variant }}</div>
            </td>
            <td class="r">{{ it.qty }}</td>
            <td class="r">{{ formatRupiah(it.price) }}</td>
            <td class="r">{{ formatRupiah(it.subtotal) }}</td>
          </tr>
        </tbody>
      </table>

      <div class="receipt-totals">
        <div class="receipt-total-row"><span>Subtotal</span><span>{{ formatRupiah(t.subtotal) }}</span></div>
        <div v-if="t.productSavings" class="receipt-total-row"><span>Diskon produk</span><span>−{{ formatRupiah(t.productSavings) }}</span></div>
        <div v-if="t.voucherDiscount" class="receipt-total-row"><span>Voucher</span><span>−{{ formatRupiah(t.voucherDiscount) }}</span></div>
        <div v-if="t.bundleDiscount" class="receipt-total-row"><span>Diskon bundling</span><span>−{{ formatRupiah(t.bundleDiscount) }}</span></div>
        <div v-if="hasShippingRow" class="receipt-total-row">
          <span>Ongkir</span>
          <span>{{ t.shippingFree ? 'Gratis' : formatRupiah(t.shipping) }}</span>
        </div>
        <div class="receipt-total-row grand"><span>Total Pembayaran</span><span>{{ formatRupiah(t.grandTotal) }}</span></div>
        <div v-if="r.paid !== undefined && r.paid !== null" class="receipt-total-row"><span>Dibayar</span><span>{{ formatRupiah(r.paid) }}</span></div>
        <div v-if="r.change !== undefined && r.change !== null" class="receipt-total-row"><span>Kembalian</span><span>{{ formatRupiah(r.change) }}</span></div>
      </div>

      <div class="receipt-foot">
        <div>Terima kasih telah berbelanja di {{ STORE_NAME }}.</div>
        <div>Nota ini adalah bukti pembayaran yang sah.</div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.receipt-sheet {
  color: #111827;
  background: #fff;
  font-family: 'Segoe UI', system-ui, -apple-system, Arial, sans-serif;
  font-size: 12.5px;
  line-height: 1.5;
}

.receipt-head {
  text-align: center;
  border-bottom: 2px solid #111827;
  padding-bottom: 10px;
  margin-bottom: 12px;
}

.receipt-store {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.receipt-addr {
  font-size: 11px;
  color: #4b5563;
}

.receipt-doc-title {
  margin-top: 8px;
  font-size: 13px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #1d4ed8;
}

.receipt-meta {
  margin-bottom: 12px;
}

.receipt-meta-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 2px 0;
  font-size: 12px;
}

.receipt-meta-row > span:first-child {
  color: #6b7280;
}

.receipt-items {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 12px;
}

.receipt-items th {
  text-align: left;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #4b5563;
  border-bottom: 1px solid #111827;
  padding: 5px 4px;
}

.receipt-items td {
  padding: 6px 4px;
  border-bottom: 1px dashed #d1d5db;
  vertical-align: top;
}

.receipt-items .r {
  text-align: right;
  white-space: nowrap;
}

.receipt-variant {
  font-size: 11px;
  color: #6b7280;
}

.receipt-totals {
  margin-left: auto;
  max-width: 320px;
}

.receipt-total-row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 2px 0;
  font-size: 12px;
}

.receipt-total-row.grand {
  margin-top: 6px;
  padding-top: 7px;
  border-top: 2px solid #111827;
  font-size: 14px;
  font-weight: 800;
}

.receipt-foot {
  margin-top: 18px;
  padding-top: 10px;
  border-top: 1px dashed #9ca3af;
  text-align: center;
  font-size: 11px;
  color: #6b7280;
}
</style>
