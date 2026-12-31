import { reactive, computed } from 'vue'
import { loadLocal, saveLocal } from '../utils/format'

export const ORDER_STATUSES = [
  { key: 'Menunggu Pembayaran', color: 'amber' },
  { key: 'Dibayar', color: 'blue' },
  { key: 'Diproses', color: 'blue' },
  { key: 'Dikemas', color: 'indigo' },
  { key: 'Dikirim', color: 'blue' },
  { key: 'Selesai', color: 'green' },
  { key: 'Dibatalkan', color: 'red' },
]

export const ORDER_FLOW = ['Menunggu Pembayaran', 'Dibayar', 'Diproses', 'Dikemas', 'Dikirim', 'Selesai']

export const PAYMENT_METHODS = [
  { key: 'Transfer Bank', desc: 'BCA, Mandiri, BNI, BRI, Permata' },
  { key: 'Virtual Account', desc: 'Bayar dari ATM / mobile banking' },
  { key: 'E-Wallet', desc: 'DANA, OVO, GoPay, ShopeePay' },
  { key: 'QRIS', desc: 'Scan QR dari aplikasi apa pun' },
  { key: 'Kartu Kredit', desc: 'Visa, Mastercard, JCB (3D Secure)' },
  { key: 'Cicilan 0%', desc: 'Cicilan tanpa bunga 3 / 6 / 12 bulan' },
  { key: 'COD', desc: 'Bayar di tempat (area tertentu)' },
]

export const BANK_PAYMENT_METHODS = ['Transfer Bank', 'Virtual Account']

export function isBankPaymentMethod(method) {
  return BANK_PAYMENT_METHODS.includes(String(method || ''))
}

function sampleOrders() {
  const now = Date.now()
  const mk = (i, products, customer, status, total, payment) => ({
    id: 'JES-' + (1000 + i),
    createdAt: new Date(now - i * 86400000 * 1.7).toISOString(),
    customer: { name: customer, email: customer.toLowerCase().replace(/\s+/g, '.') + '@example.com', phone: '+62 812-0000-' + (1000 + i), address: 'Jl. Sudirman No. ' + (i + 3) + ', Bandung', city: 'Bandung', postalCode: '4011' + i, note: '' },
    items: products.map(([productId, name, price, qty, category, brand]) => ({ productId, name, brand: brand || '', category, price, originalPrice: price, qty })),
    shippingMethod: 'regular',
    paymentMethod: payment,
    totals: { subtotal: total, productSavings: 0, voucherDiscount: 0, bundleDiscount: 0, shipping: 15000, shippingSaved: 0, shippingFree: false, savings: 0, grandTotal: total + 15000 },
    status,
    shippingInfo: {},
    history: [{ status: 'Menunggu Pembayaran', at: new Date(now - i * 86400000 * 1.7).toISOString() }],
    source: 'seed',
  })
  return [
    mk(1, [['p79', 'Apple iPhone 15 Pro Max', 19999000, 1, 'smartphone', 'Apple']], 'Rina Kusuma', 'Diproses', 19999000, 'E-Wallet'),
    mk(2, [['p99', 'Apple AirPods Pro 2', 3499000, 1, 'earbuds', 'Apple'], ['p126', 'Anker PowerCore 20000', 499000, 1, 'charger', 'Anker']], 'Dani Firmansyah', 'Dikemas', 3998000, 'Transfer Bank'),
    mk(3, [['p105', 'Samsung QLED QN90D 55"', 8999000, 1, 'tv', 'Samsung']], 'Mega Putri', 'Dikirim', 8999000, 'Virtual Account'),
    mk(4, [['p116', 'Sony PlayStation 5', 7499000, 1, 'console', 'Sony'], ['p119', 'Logitech MX Keys', 1199000, 1, 'keyboard', 'Logitech'], ['p121', 'Logitech MX Master 3S', 1299000, 1, 'mouse', 'Logitech']], 'Fajar Hidayat', 'Menunggu Pembayaran', 9997000, 'QRIS'),
    mk(5, [['p87', 'Apple MacBook Air M3', 15999000, 1, 'laptop', 'Apple']], 'Siti Nurhaliza', 'Selesai', 15999000, 'Kartu Kredit'),
    mk(6, [['p96', 'Sony WH-1000XM5', 4299000, 1, 'headphones', 'Sony']], 'Budi Santoso', 'Dibatalkan', 4299000, 'COD'),
    {
      ...mk(7, [['p96', 'Sony WH-1000XM5', 4299000, 1, 'headphones', 'Sony']], 'User Jamal', 'Selesai', 4299000, 'Virtual Account'),
      customer: { name: 'User Jamal', email: 'user@jamalelektronikstore.id', phone: '+62 811-0000-0003', address: 'Jl. Asia Afrika No. 18, Bandung', city: 'Bandung', postalCode: '40111', note: '' },
      userEmail: 'user@jamalelektronikstore.id',
      userName: 'User Jamal',
    },
    {
      ...mk(8, [['p119', 'Logitech MX Keys', 1199000, 1, 'keyboard', 'Logitech']], 'User Jamal', 'Menunggu Pembayaran', 1199000, 'QRIS'),
      customer: { name: 'User Jamal', email: 'user@jamalelektronikstore.id', phone: '+62 811-0000-0003', address: 'Jl. Asia Afrika No. 18, Bandung', city: 'Bandung', postalCode: '40111', note: '' },
      userEmail: 'user@jamalelektronikstore.id',
      userName: 'User Jamal',
    },
  ]
}

const savedOrders = loadLocal('orders', null)

function restoreOrders(saved) {
  if (!Array.isArray(saved) || !saved.length) return sampleOrders()
  const kept = saved.filter((o) => o.source !== 'seed')
  const restoredSeeds = sampleOrders().filter((o) => o.source === 'seed')
  return [...kept, ...restoredSeeds]
}

export const orders = reactive({
  list: restoreOrders(savedOrders),
})

function persist() {
  saveLocal('orders', orders.list)
}

persist()

function genId() {
  const rand = Math.floor(1000 + Math.random() * 9000)
  return 'JES-' + Date.now().toString(36).toUpperCase() + '-' + rand
}

export function createOrder({ customer, shippingMethod, paymentMethod, items, totals, note, userEmail, userName, source }) {
  const order = {
    id: genId(),
    createdAt: new Date().toISOString(),
    customer: { ...customer, note: note || customer.note || '' },
    items: items.map((i) => ({ ...i })),
    shippingMethod,
    paymentMethod,
    totals: { ...totals },
    status: paymentMethod === 'COD' ? 'Diproses' : 'Menunggu Pembayaran',
    shippingInfo: {},
    history: [{ status: paymentMethod === 'COD' ? 'Diproses' : 'Menunggu Pembayaran', at: new Date().toISOString() }],
    userEmail: userEmail || customer.email || '',
    userName: userName || customer.name || '',
    source: source || 'web',
  }
  orders.list.unshift(order)
  persist()
  return order
}

export function findOrder(id) {
  return orders.list.find((o) => o.id === id) || null
}

export function updateOrderStatus(id, status) {
  const order = findOrder(id)
  if (!order) return null
  if (!ORDER_STATUSES.some((s) => s.key === status)) return null
  order.status = status
  order.history = order.history || []
  order.history.push({ status, at: new Date().toISOString() })
  persist()
  return order
}

// Pembayaran bank oleh pelanggan: otomatis dikonfirmasi dan pesanan langsung dikemas.
export function payOrder(id) {
  const order = findOrder(id)
  if (!order) return null
  if (order.status !== 'Menunggu Pembayaran') return order
  const now = new Date().toISOString()
  order.history = order.history || []
  order.paymentStatus = 'Lunas'
  order.paidAt = now
  if (isBankPaymentMethod(order.paymentMethod)) {
    order.status = 'Dikemas'
    order.history.push({ status: 'Dibayar', at: now, note: 'Pembayaran bank otomatis' })
    order.history.push({ status: 'Dikemas', at: now, note: 'Otomatis dikemas setelah pembayaran bank' })
  } else {
    order.status = 'Dibayar'
    order.history.push({ status: 'Dibayar', at: now, note: 'Pembayaran dikonfirmasi pelanggan' })
  }
  persist()
  return order
}

export function setShippingInfo(id, info) {
  const order = findOrder(id)
  if (!order) return null
  order.shippingInfo = { ...(order.shippingInfo || {}), ...info }
  persist()
  return order
}

export function updateOrdersEmail(oldEmail, newEmail) {
  const from = String(oldEmail || '').toLowerCase()
  const to = String(newEmail || '').toLowerCase()
  if (!from || !to || from === to) return
  let changed = false
  for (const o of orders.list) {
    if (String(o.userEmail || '').toLowerCase() === from) {
      o.userEmail = to
      changed = true
    }
    if (String(o.customer?.email || '').toLowerCase() === from) {
      o.customer.email = to
      changed = true
    }
  }
  if (changed) persist()
}

export function cancelOrder(id) {
  const order = findOrder(id)
  if (!order) return null
  if (order.status === 'Selesai' || order.status === 'Dikirim') return null
  order.status = 'Dibatalkan'
  order.history.push({ status: 'Dibatalkan', at: new Date().toISOString() })
  persist()
  return order
}

export function deleteOrder(id) {
  const i = orders.list.findIndex((o) => o.id === id)
  if (i >= 0) orders.list.splice(i, 1)
  persist()
}

export const orderStats = computed(() => {
  const list = orders.list
  const paid = list.filter((o) => !['Menunggu Pembayaran', 'Dibatalkan'].includes(o.status))
  return {
    total: list.length,
    revenue: paid.reduce((a, o) => a + (o.totals?.grandTotal || 0), 0),
    pending: list.filter((o) => o.status === 'Menunggu Pembayaran').length,
    processing: list.filter((o) => ['Dibayar', 'Diproses', 'Dikemas'].includes(o.status)).length,
    shipped: list.filter((o) => o.status === 'Dikirim').length,
    completed: list.filter((o) => o.status === 'Selesai').length,
    cancelled: list.filter((o) => o.status === 'Dibatalkan').length,
  }
})
