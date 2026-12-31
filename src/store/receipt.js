import { reactive, nextTick } from 'vue'

export const receiptPrint = reactive({
  active: false,
  data: null,
})

function cleanup() {
  receiptPrint.active = false
  receiptPrint.data = null
  window.removeEventListener('afterprint', cleanup)
  document.body.classList.remove('printing-receipt')
}

export async function printReceipt(data) {
  if (!data) return
  receiptPrint.data = data
  receiptPrint.active = true
  document.body.classList.add('printing-receipt')
  await nextTick()
  window.removeEventListener('afterprint', cleanup)
  window.addEventListener('afterprint', cleanup)
  window.print()
}

function variantLabel(item) {
  if (item?.variantLabel) return String(item.variantLabel)
  return [
    item?.color ? `Warna: ${item.color}` : '',
    item?.size ? `Ukuran: ${item.size}` : '',
    item?.variant ? `Varian: ${item.variant}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

export function buildOrderReceipt(order) {
  if (!order) return null
  const t = order.totals || {}
  const unpaid = order.status === 'Menunggu Pembayaran'
  const cancelled = order.status === 'Dibatalkan'
  let paymentStatus = 'Lunas'
  if (cancelled) paymentStatus = 'Dibatalkan'
  else if (unpaid) paymentStatus = 'Belum Dibayar'
  else if (order.paymentMethod === 'COD' && order.status !== 'Selesai') paymentStatus = 'Bayar di Tempat (COD)'

  return {
    title: 'Nota Pembayaran',
    number: order.id,
    date: order.createdAt,
    customer: {
      name: order.customer?.name || '-',
      phone: order.customer?.phone || '',
    },
    paymentMethod: order.paymentMethod || '-',
    paymentStatus,
    items: (order.items || []).map((it) => {
      const qty = Math.max(1, Number(it.qty) || 1)
      const price = Number(it.price) || 0
      return {
        name: it.name,
        variant: variantLabel(it),
        qty,
        price,
        subtotal: price * qty,
      }
    }),
    totals: {
      subtotal: Number(t.subtotal) || 0,
      productSavings: Number(t.productSavings) || 0,
      voucherDiscount: Number(t.voucherDiscount) || 0,
      bundleDiscount: Number(t.bundleDiscount) || 0,
      shipping: Number(t.shipping) || 0,
      shippingFree: !!t.shippingFree,
      grandTotal: Number(t.grandTotal) || 0,
    },
  }
}

export function buildPosReceipt({
  id,
  createdAt,
  cashier,
  customerName,
  paymentMethod,
  items = [],
  total = 0,
  paid,
  change,
} = {}) {
  const totalValue = Number(total) || 0
  return {
    title: 'Struk Pembayaran',
    number: id || '-',
    date: createdAt || new Date().toISOString(),
    cashier: cashier || '',
    customer: { name: customerName || 'Pelanggan Toko', phone: '' },
    paymentMethod: paymentMethod || '-',
    paymentStatus: 'Lunas',
    items: (items || []).map((it) => {
      const qty = Math.max(1, Number(it.qty) || 1)
      const price = Number(it.price) || 0
      return {
        name: it.name,
        variant: variantLabel(it),
        qty,
        price,
        subtotal: price * qty,
      }
    }),
    totals: {
      subtotal: totalValue,
      grandTotal: totalValue,
    },
    paid: paid !== undefined && paid !== null && Number(paid) > 0 ? Number(paid) : undefined,
    change: change !== undefined && change !== null ? Number(change) : undefined,
  }
}
