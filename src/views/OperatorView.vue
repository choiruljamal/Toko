<script setup>
import { ref, reactive, computed, nextTick } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import {
  catalog, categoryName,
} from '../store/catalog'
import { orders, updateOrderStatus, ORDER_STATUSES } from '../store/orders'
import { users, auth, logout, removeUser, createManagedUser, updateUser } from '../store/auth'
import { toast } from '../store/toasts'
import LoginForm from '../components/LoginForm.vue'
import ProfileModal from '../components/ProfileModal.vue'
import { STORE_NAME, STORE_ADDRESS, STORE_PHONE, STORE_EMAIL, formatRupiah, formatDateTime, initials } from '../utils/format'

const router = useRouter()
const tab = ref('ringkasan')
const profileOpen = ref(false)
const profileModalOpen = ref(false)

const navItems = [
  { key: 'ringkasan', label: 'Ringkasan Bisnis' },
  { key: 'pesanan', label: 'Laporan Penjualan' },
  { key: 'pelanggan', label: 'Manajemen User' },
]

const pageTitle = computed(() => navItems.find((n) => n.key === tab.value)?.label || 'Bos / Owner')

function handleLogout() {
  logout()
  profileOpen.value = false
  toast.success('Anda berhasil keluar.')
  router.push('/')
}

const totalRevenue = computed(() =>
  orders.list.filter((o) => !['Dibatalkan', 'Menunggu Pembayaran'].includes(o.status)).reduce((a, o) => a + (o.totals?.grandTotal || 0), 0),
)
const totalOrders = computed(() => orders.list.length)
const totalProducts = computed(() => catalog.products.length)
const totalCustomers = computed(() => customersList.value.length)
const lowStock = computed(() => catalog.products.filter((p) => (Number(p.stock) || 0) <= 5))

const customerSearch = ref('')
const userRoleFilter = ref('')

const customersList = computed(() => {
  const map = new Map()
  for (const u of users.list) map.set(u.email.toLowerCase(), { ...u, orders: 0, spent: 0 })
  for (const o of orders.list) {
    const email = (o.userEmail || o.customer?.email || '').toLowerCase()
    if (!email) continue
    if (!map.has(email)) map.set(email, { id: 'order-' + email, name: o.customer?.name || email, email, phone: o.customer?.phone || '', role: 'user', orders: 0, spent: 0 })
    const c = map.get(email)
    c.orders++
    if (o.status !== 'Dibatalkan') c.spent += o.totals?.grandTotal || 0
  }
  return [...map.values()]
})

const filteredCustomers = computed(() => {
  let list = customersList.value
  if (userRoleFilter.value) list = list.filter((c) => (c.role || 'user') === userRoleFilter.value)
  const q = customerSearch.value.trim().toLowerCase()
  if (!q) return list
  return list.filter((c) => (c.name + ' ' + c.email + ' ' + (c.phone || '') + ' ' + (c.role || '')).toLowerCase().includes(q))
})

const revenueByCategory = computed(() => {
  const sums = {}
  for (const o of orders.list) {
    if (o.status === 'Dibatalkan') continue
    for (const item of o.items || []) {
      const cat = item.category || 'lainnya'
      sums[cat] = (sums[cat] || 0) + (Number(item.price) || 0) * (Number(item.qty) || 0)
    }
  }
  const entries = Object.entries(sums).sort((a, b) => b[1] - a[1]).slice(0, 8)
  const max = Math.max(1, ...entries.map((e) => e[1]))
  return entries.map(([key, value]) => ({ key, name: categoryName(key), value, pct: Math.round((value / max) * 100) }))
})

const salesByMonth = computed(() => {
  const buckets = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    buckets.push({ key: d.getFullYear() + '-' + d.getMonth(), name: d.toLocaleDateString('id-ID', { month: 'short' }), value: 0 })
  }
  for (const o of orders.list) {
    if (o.status === 'Dibatalkan') continue
    const d = new Date(o.createdAt)
    const key = d.getFullYear() + '-' + d.getMonth()
    const b = buckets.find((x) => x.key === key)
    if (b) b.value += o.totals?.grandTotal || 0
  }
  const max = Math.max(1, ...buckets.map((b) => b.value))
  return buckets.map((b) => ({ ...b, pct: Math.round((b.value / max) * 100) }))
})

const recentOrders = computed(() => [...orders.list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6))

function statusClass(status) { return 'status-' + String(status).replace(/\s+/g, '-') }

const orderFilterStatus = ref('')
const orderSearch = ref('')
const expandedOrder = ref(null)

const filteredOrders = computed(() => {
  let list = [...orders.list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  if (orderFilterStatus.value) list = list.filter((o) => o.status === orderFilterStatus.value)
  const q = orderSearch.value.trim().toLowerCase()
  if (q) list = list.filter((o) => (o.id + ' ' + (o.customer?.name || '') + ' ' + (o.customer?.email || '')).toLowerCase().includes(q))
  return list
})

function handleOrderStatus(order, status) {
  updateOrderStatus(order.id, status)
  toast.success(`Status pesanan ${order.id} → ${status}`)
}

const reportPrint = reactive({ active: false, data: null })

function itemVariantText(item) {
  if (item?.variantLabel) return String(item.variantLabel)
  return [
    item?.color ? `Warna: ${item.color}` : '',
    item?.size ? `Ukuran: ${item.size}` : '',
    item?.variant ? `Varian: ${item.variant}` : '',
  ]
    .filter(Boolean)
    .join(' · ')
}

function buildSalesReport() {
  const rows = filteredOrders.value.map((o) => {
    const items = (o.items || []).map((it) => {
      const qty = Math.max(1, Number(it.qty) || 1)
      const price = Number(it.price) || 0
      return {
        name: it.name || '-',
        variant: itemVariantText(it),
        qty,
        price,
        subtotal: price * qty,
      }
    })
    return {
      id: o.id,
      date: o.createdAt,
      customer: o.customer?.name || '-',
      customerEmail: o.customer?.email || '',
      paymentMethod: o.paymentMethod || '-',
      status: o.status || '-',
      items,
      itemCount: items.reduce((a, i) => a + i.qty, 0),
      total: Number(o.totals?.grandTotal) || 0,
    }
  })
  const activeRows = rows.filter((r) => r.status !== 'Dibatalkan')
  return {
    title: 'Laporan Penjualan',
    generatedAt: new Date().toISOString(),
    printedBy: auth.name || 'Operator',
    filterStatus: orderFilterStatus.value || 'Semua Status',
    search: orderSearch.value.trim(),
    rows,
    summary: {
      transactions: rows.length,
      activeTransactions: activeRows.length,
      cancelled: rows.length - activeRows.length,
      itemsSold: activeRows.reduce((a, r) => a + r.itemCount, 0),
      revenue: activeRows.reduce((a, r) => a + r.total, 0),
    },
  }
}

async function printOrder() {
  reportPrint.data = buildSalesReport()
  reportPrint.active = true
  document.body.classList.add('printing-report')
  await nextTick()
  const cleanup = () => {
    reportPrint.active = false
    reportPrint.data = null
    document.body.classList.remove('printing-report')
    window.removeEventListener('afterprint', cleanup)
  }
  window.removeEventListener('afterprint', cleanup)
  window.addEventListener('afterprint', cleanup)
  window.print()
}

function handleRemoveUser(user) {
  if (user.id === 'u-operator' || (user.email || '').toLowerCase() === (auth.email || '').toLowerCase()) {
    toast.error('Akun Bos / Pemilik utama tidak bisa dihapus.')
    return
  }
  if (!confirm(`Hapus akun ${user.email}?`)) return
  removeUser(user.id)
  toast.success('Akun berhasil dihapus.')
}

const userFormOpen = ref(false)
const editingUserId = ref(null)
const editingUserRole = ref(null)
const userForm = reactive({ name: '', email: '', phone: '', role: 'admin', password: '' })

function startAddUser() {
  Object.assign(userForm, { name: '', email: '', phone: '', role: 'admin', password: '' })
  editingUserId.value = null
  editingUserRole.value = null
  userFormOpen.value = true
}

function startEditUser(u) {
  Object.assign(userForm, { name: u.name || '', email: u.email || '', phone: u.phone || '', role: 'admin', password: '' })
  editingUserId.value = u.id
  editingUserRole.value = u.role || 'user'
  userFormOpen.value = true
}

function cancelUserForm() {
  userFormOpen.value = false
  editingUserId.value = null
  editingUserRole.value = null
}

function submitUserForm() {
  if (editingUserId.value) {
    const patch = {
      name: userForm.name,
      email: userForm.email,
      phone: userForm.phone,
      password: userForm.password ? userForm.password : undefined,
    }
    if (editingUserRole.value === 'admin') patch.role = 'admin'
    const res = updateUser(editingUserId.value, patch)
    if (!res.ok) { toast.error(res.msg); return }
    toast.success('Data akun berhasil diperbarui.')
  } else {
    const res = createManagedUser({
      name: userForm.name,
      email: userForm.email,
      phone: userForm.phone,
      role: 'admin',
      password: userForm.password,
    })
    if (!res.ok) { toast.error(res.msg); return }
    toast.success('Akun baru berhasil dibuat.')
  }
  cancelUserForm()
}

function roleLabel(role) {
  if (role === 'operator') return 'Operator (Bos)'
  if (role === 'admin') return 'Admin (Kasir)'
  return 'User (Pelanggan)'
}

function exportSalesCsv() {
  const rows = [['No Pesanan', 'Tanggal', 'Pelanggan', 'Email', 'Metode Bayar', 'Status', 'Total']]
  for (const o of filteredOrders.value) {
    rows.push([
      o.id,
      formatDateTime(o.createdAt),
      o.customer?.name || '-',
      o.customer?.email || '-',
      o.paymentMethod || '-',
      o.status || '-',
      String(o.totals?.grandTotal || 0),
    ])
  }
  const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'laporan-penjualan-jamal-elektronik.csv'
  link.click()
  URL.revokeObjectURL(url)
  toast.success('Laporan CSV berhasil diunduh.')
}
</script>

<template>
  <LoginForm v-if="!auth.loggedIn || auth.role !== 'operator'" portal-role="operator" />

  <div v-else class="dash-shell">
    <aside class="dash-sidebar">
      <RouterLink class="brand" to="/">
        <span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 3 4 14h6l-1 7 9-11h-6z" fill="currentColor" stroke="none" /></svg></span>
        <span>Jamal Elektronik<small>Panel Bos (Operator)</small></span>
      </RouterLink>

      <ul class="dash-nav">
        <li v-for="item in navItems" :key="item.key">
          <button :class="{ active: tab === item.key }" @click="tab = item.key">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 3" /></svg>
            {{ item.label }}
          </button>
        </li>
        <li><RouterLink to="/">Lihat Toko</RouterLink></li>
      </ul>

      <button class="btn btn-ghost btn-sm" style="color: #cbd5e1; justify-content: flex-start" @click="handleLogout">Keluar</button>
    </aside>

    <main class="dash-main">
      <div class="dash-header">
        <div>
          <h1>{{ pageTitle }}</h1>
          <p>Kontrol penuh owner: laporan omzet, transaksi, akun kasir & pelanggan</p>
        </div>
        <div class="flex flex-wrap" style="gap: 8px">
          <div class="dropdown" :class="{ open: profileOpen }">
            <button type="button" class="dash-user" style="cursor: pointer" @click="profileOpen = !profileOpen">
              <img v-if="auth.avatar" :src="auth.avatar" alt="Foto profil" style="width: 26px; height: 26px; border-radius: 50%; object-fit: cover; display: block; flex: none" />
              <span v-else class="avatar" style="width: 26px; height: 26px; border-radius: 50%; background: var(--primary); color: #fff; display: grid; place-items: center; font-size: 11px; font-weight: 800">{{ initials(auth.name || 'B') }}</span>
              {{ auth.name || 'Bos Jamal' }}
              <span class="badge badge-dark">operator · bos</span>
            </button>
            <div class="dropdown-menu" style="min-width: 230px">
              <div style="padding: 10px 12px">
                <div class="small muted" style="font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px">Profil Akun</div>
                <b style="color: var(--ink); font-size: 14px; display: block">{{ auth.name || 'Bos Jamal' }}</b>
                <div class="small muted">{{ auth.email || '-' }}</div>
                <div class="small muted">{{ auth.phone || '-' }}</div>
                <div class="small" style="margin-top: 6px"><span class="badge badge-dark">operator · bos</span></div>
              </div>
              <div class="sep"></div>
              <button type="button" @click="profileOpen = false; profileModalOpen = true">Edit Profil</button>
            </div>
          </div>
          <button class="btn btn-sm" style="color: var(--danger); border-color: var(--border-strong)" @click="handleLogout">Logout</button>
        </div>
      </div>

      <!-- RINGKASAN BISNIS -->
      <template v-if="tab === 'ringkasan'">
        <div class="stat-grid">
          <div class="stat-card">
            <div class="s-ico" style="background: var(--success-light); color: var(--success)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg></div>
            <div class="s-val" style="font-size: 18px">{{ formatRupiah(totalRevenue) }}</div><div class="s-label">Total Omzet</div>
          </div>
          <div class="stat-card">
            <div class="s-ico" style="background: var(--accent-light); color: var(--accent-dark)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 9h6M9 13h6" /></svg></div>
            <div class="s-val">{{ totalOrders }}</div><div class="s-label">Total Transaksi</div>
            <div class="s-trend">{{ orders.list.filter((o) => o.status === 'Menunggu Pembayaran').length }} menunggu bayar</div>
          </div>
          <div class="stat-card">
            <div class="s-ico" style="background: var(--primary-light); color: var(--primary)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h18M3 12h18M3 17h18" /></svg></div>
            <div class="s-val">{{ totalProducts }}</div><div class="s-label">Total Produk</div>
          </div>
          <div class="stat-card">
            <div class="s-ico" style="background: #e0e7ff; color: #4338ca"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg></div>
            <div class="s-val">{{ totalCustomers }}</div><div class="s-label">Total Akun & Pelanggan</div>
          </div>
        </div>

        <div class="grid grid-2" style="margin-bottom: 24px">
          <div class="panel">
            <h3>Penjualan 6 Bulan</h3>
            <p class="panel-sub">Rekap omzet per bulan (transaksi aktif)</p>
            <div class="bar-chart">
              <div v-for="b in salesByMonth" :key="b.key" class="bar">
                <div class="bar-fill" :style="{ height: b.pct + '%' }" :title="formatRupiah(b.value)"></div>
                <div class="bar-label">{{ b.name }}</div>
              </div>
            </div>
          </div>
          <div class="panel">
            <h3>Pendapatan per Kategori</h3>
            <p class="panel-sub">Kategori paling menguntungkan</p>
            <div v-if="revenueByCategory.length">
              <div v-for="c in revenueByCategory" :key="c.key" style="margin-bottom: 10px">
                <div class="flex-between" style="font-size: 12.5px; margin-bottom: 4px"><span>{{ c.name }}</span><b style="color: var(--ink)">{{ formatRupiah(c.value) }}</b></div>
                <div style="height: 7px; border-radius: 999px; background: var(--surface-2); overflow: hidden"><div style="height: 100%; border-radius: 999px; background: var(--primary); transition: width .8s ease" :style="{ width: c.pct + '%' }"></div></div>
              </div>
            </div>
            <p v-else class="muted small">Belum ada data penjualan.</p>
          </div>
        </div>

        <div class="panel">
          <div class="flex-between mb-2"><h3 style="margin: 0">Transaksi Terbaru</h3><button class="btn btn-ghost btn-sm" @click="tab = 'pesanan'">Lihat Laporan Lengkap →</button></div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>No. Transaksi</th><th>Pelanggan</th><th>Total</th><th>Status</th><th>Waktu</th></tr></thead>
              <tbody>
                <tr v-for="o in recentOrders" :key="o.id">
                  <td><b style="color: var(--ink)">{{ o.id }}</b></td>
                  <td>{{ o.customer?.name || '-' }}<div class="small muted">{{ o.customer?.email || '' }}</div></td>
                  <td><b style="color: var(--ink)">{{ formatRupiah(o.totals?.grandTotal || 0) }}</b></td>
                  <td><span class="order-status" :class="statusClass(o.status)">{{ o.status }}</span></td>
                  <td class="muted small">{{ formatDateTime(o.createdAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <h3>Monitoring Stok Menipis</h3>
          <p class="panel-sub">Produk dengan stok ≤ 5 unit (penambahan stok & produk dikelola oleh Admin)</p>
          <div v-if="!lowStock.length" class="muted small">Semua stok aman.</div>
          <div v-else class="table-wrap">
            <table class="table">
              <thead><tr><th>Produk</th><th>Kategori</th><th>Sisa Stok</th><th>Status</th></tr></thead>
              <tbody>
                <tr v-for="p in lowStock" :key="p.id">
                  <td><b style="color: var(--ink)">{{ p.name }}</b></td>
                  <td>{{ categoryName(p.category) }}</td>
                  <td><b>{{ p.stock }}</b></td>
                  <td><span class="badge" :class="(p.stock || 0) <= 0 ? 'badge-danger' : 'badge-warning'">{{ (p.stock || 0) <= 0 ? 'Habis' : 'Menipis' }}</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- LAPORAN PENJUALAN -->
      <template v-if="tab === 'pesanan'">
        <div class="panel">
          <div class="flex-between flex-wrap mb-2" style="gap: 10px">
            <div class="flex flex-wrap" style="gap: 8px">
              <input v-model="orderSearch" class="input" style="max-width: 240px" placeholder="Cari no. transaksi / pelanggan..." />
              <select v-model="orderFilterStatus" class="select" style="max-width: 200px">
                <option value="">Semua Status</option>
                <option v-for="s in ORDER_STATUSES" :key="s.key" :value="s.key">{{ s.key }}</option>
              </select>
            </div>
            <div class="flex flex-wrap" style="gap: 8px">
              <button class="btn btn-sm no-print" @click="exportSalesCsv">Ekspor CSV</button>
              <button class="btn btn-sm no-print" @click="printOrder">Cetak Laporan</button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>No. Transaksi</th><th>Pelanggan</th><th>Produk</th><th>Total</th><th>Pembayaran</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                <template v-for="o in filteredOrders" :key="o.id">
                  <tr>
                    <td><b style="color: var(--ink)">{{ o.id }}</b><div class="small muted">{{ formatDateTime(o.createdAt) }}</div></td>
                    <td>{{ o.customer?.name || '-' }}<div class="small muted">{{ o.customer?.email || '' }}</div><div class="small muted">{{ o.customer?.phone || '' }}</div></td>
                    <td>{{ o.items?.length || 0 }} item<div class="small muted" style="max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ (o.items || []).map((i) => i.name + (i.variantLabel ? ' (' + i.variantLabel + ')' : '')).join(', ') }}</div></td>
                    <td><b style="color: var(--ink)">{{ formatRupiah(o.totals?.grandTotal || 0) }}</b></td>
                    <td class="small">{{ o.paymentMethod }}<div class="muted">{{ { regular: 'Reguler', express: 'Express', sameday: 'Same Day' }[o.shippingMethod] || o.shippingMethod }}</div></td>
                    <td>
                      <select class="select" style="min-width: 150px; padding: 5px 8px; font-size: 12.5px" :value="o.status" @change="handleOrderStatus(o, $event.target.value)">
                        <option v-for="s in ORDER_STATUSES" :key="s.key" :value="s.key">{{ s.key }}</option>
                      </select>
                    </td>
                    <td><button class="btn btn-sm" @click="expandedOrder = expandedOrder === o.id ? null : o.id">{{ expandedOrder === o.id ? 'Tutup' : 'Detail' }}</button></td>
                  </tr>
                  <tr v-if="expandedOrder === o.id">
                    <td colspan="7" style="background: var(--surface-2)">
                      <div class="grid grid-2" style="gap: 18px; padding: 8px">
                        <div>
                          <div class="small label">Produk</div>
                          <div v-for="item in o.items" :key="(item.variantKey || '') + item.productId + item.name" class="small" style="padding: 4px 0">{{ item.name }}<span v-if="item.variantLabel || item.color"> · {{ item.variantLabel || ('Warna: ' + item.color) }}</span> × {{ item.qty }} - {{ formatRupiah(item.price * item.qty) }}</div>
                          <div class="small mt-1"><b>Total {{ formatRupiah(o.totals?.grandTotal || 0) }}</b></div>
                        </div>
                        <div>
                          <div class="small label">Alamat / Keterangan</div>
                          <p class="small" style="margin: 4px 0">{{ o.customer?.address }}<br />{{ o.customer?.city }} {{ o.customer?.postalCode }}</p>
                          <p v-if="o.customer?.note" class="small muted">Catatan: {{ o.customer.note }}</p>
                          <p v-if="o.shippingInfo?.trackingNumber" class="small">Resi: <b>{{ o.shippingInfo.trackingNumber }}</b> {{ o.shippingInfo?.courier || '' }}</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
          <p class="small muted mt-1">{{ filteredOrders.length }} transaksi</p>
        </div>
      </template>

      <!-- MANAJEMEN USER -->
      <template v-if="tab === 'pelanggan'">
        <div class="panel">
          <div class="flex-between flex-wrap mb-2" style="gap: 10px">
            <div class="flex flex-wrap" style="gap: 8px">
              <input v-model="customerSearch" class="input" style="max-width: 260px" placeholder="Cari nama / email / telepon..." />
              <select v-model="userRoleFilter" class="select" style="max-width: 190px">
                <option value="">Semua Role</option>
                <option value="operator">Operator (Bos)</option>
                <option value="admin">Admin (Kasir)</option>
                <option value="user">User (Pelanggan)</option>
              </select>
            </div>
            <button class="btn btn-primary" @click="startAddUser">+ Tambah Akun Kasir / User</button>
          </div>

          <div v-if="userFormOpen" class="card card-pad mb-2 animate-in" style="background: var(--surface-2)">
            <h3>{{ editingUserId ? 'Edit Akun Pengguna' : 'Tambah Akun Kasir / Pelanggan' }}</h3>
            <div class="grid grid-2 mt-1" style="gap: 12px">
              <div class="field"><label class="label">Nama Lengkap *</label><input v-model="userForm.name" class="input" placeholder="Nama lengkap" /></div>
              <div class="field"><label class="label">Email *</label><input v-model="userForm.email" type="email" class="input" placeholder="email@domain.com" /></div>
              <div class="field"><label class="label">Telepon</label><input v-model="userForm.phone" class="input" placeholder="08xxxxxxxxxx" /></div>
              <div class="field">
                <label class="label">Role / Hak Akses</label>
                <select v-if="!editingUserId || editingUserRole === 'admin'" v-model="userForm.role" class="select" :disabled="editingUserId === 'u-operator'">
                  <option value="admin">Admin (Kasir)</option>
                </select>
                <div v-else class="input" style="background: var(--surface); color: var(--muted)">{{ roleLabel(editingUserRole) }}</div>
                <div class="hint">Role / hak akses hanya untuk Kasir (Admin).</div>
              </div>
              <div class="field" style="grid-column: 1 / -1">
                <label class="label">{{ editingUserId ? 'Password Baru (kosongkan jika tidak diubah)' : 'Password * (min. 6 karakter)' }}</label>
                <input v-model="userForm.password" type="password" class="input" placeholder="Minimal 6 karakter" />
              </div>
            </div>
            <div class="flex" style="gap: 8px; margin-top: 8px">
              <button class="btn btn-primary" @click="submitUserForm">{{ editingUserId ? 'Simpan Perubahan' : 'Buat Akun' }}</button>
              <button class="btn" @click="cancelUserForm">Batal</button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Nama</th><th>Email</th><th>Telepon</th><th>Role</th><th>Pesanan</th><th>Total Belanja</th><th>Aksi</th></tr></thead>
              <tbody>
                <tr v-for="c in filteredCustomers" :key="c.id || c.email">
                  <td><b style="color: var(--ink)">{{ c.name || '-' }}</b></td>
                  <td>{{ c.email }}</td>
                  <td class="small">{{ c.phone || '-' }}</td>
                  <td>
                    <span
                      class="badge"
                      :class="c.role === 'operator' ? 'badge-dark' : c.role === 'admin' ? 'badge-primary' : 'badge-accent'"
                    >
                      {{ roleLabel(c.role) }}
                    </span>
                  </td>
                  <td>{{ c.orders || 0 }}</td>
                  <td><b style="color: var(--ink)">{{ formatRupiah(c.spent || 0) }}</b></td>
                  <td>
                    <div class="flex" style="gap: 6px">
                      <button v-if="String(c.id).startsWith('u-')" class="btn btn-sm" @click="startEditUser(c)">Edit</button>
                      <button
                        v-if="String(c.id).startsWith('u-') && c.id !== 'u-operator' && (c.email || '').toLowerCase() !== (auth.email || '').toLowerCase()"
                        class="btn btn-sm btn-danger"
                        @click="handleRemoveUser(c)"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="small muted mt-1">{{ filteredCustomers.length }} akun terdaftar</p>
        </div>
      </template>

    </main>
  </div>

  <ProfileModal v-model:open="profileModalOpen" />

  <Teleport to="body">
    <div v-if="reportPrint.active && reportPrint.data" class="report-sheet">
      <div class="report-head">
        <div>
          <div class="report-store">{{ STORE_NAME }}</div>
          <div class="report-addr">{{ STORE_ADDRESS }}</div>
          <div class="report-addr">Telp: {{ STORE_PHONE }} · {{ STORE_EMAIL }}</div>
        </div>
        <div class="report-title-wrap">
          <div class="report-title">{{ reportPrint.data.title }}</div>
          <div class="report-meta-line">Dicetak: {{ formatDateTime(reportPrint.data.generatedAt) }}</div>
          <div class="report-meta-line">Oleh: {{ reportPrint.data.printedBy }}</div>
        </div>
      </div>

      <div class="report-summary">
        <div class="report-summary-item"><span>Filter Status</span><b>{{ reportPrint.data.filterStatus }}</b></div>
        <div v-if="reportPrint.data.search" class="report-summary-item"><span>Pencarian</span><b>{{ reportPrint.data.search }}</b></div>
        <div class="report-summary-item"><span>Jumlah Transaksi</span><b>{{ reportPrint.data.summary.transactions }}</b></div>
        <div class="report-summary-item"><span>Item Terjual</span><b>{{ reportPrint.data.summary.itemsSold }}</b></div>
        <div class="report-summary-item"><span>Total Omzet</span><b>{{ formatRupiah(reportPrint.data.summary.revenue) }}</b></div>
      </div>

      <table class="report-table">
        <thead>
          <tr>
            <th style="width: 30px">No</th>
            <th style="width: 150px">Transaksi</th>
            <th style="width: 150px">Pelanggan</th>
            <th>Rincian Pembelian</th>
            <th style="width: 95px">Pembayaran</th>
            <th style="width: 105px">Status</th>
            <th class="r" style="width: 110px">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, idx) in reportPrint.data.rows" :key="row.id">
            <td>{{ idx + 1 }}</td>
            <td>
              <b>{{ row.id }}</b>
              <div class="report-sub">{{ formatDateTime(row.date) }}</div>
            </td>
            <td>
              {{ row.customer }}
              <div v-if="row.customerEmail" class="report-sub">{{ row.customerEmail }}</div>
            </td>
            <td>
              <div v-for="(it, i) in row.items" :key="i" class="report-item">
                <span>
                  {{ it.name }}
                  <span v-if="it.variant" class="report-sub"> · {{ it.variant }}</span>
                </span>
                <span class="report-item-calc">{{ it.qty }} × {{ formatRupiah(it.price) }} = {{ formatRupiah(it.subtotal) }}</span>
              </div>
              <div v-if="!row.items.length" class="report-sub">-</div>
            </td>
            <td>{{ row.paymentMethod }}</td>
            <td>{{ row.status }}</td>
            <td class="r"><b>{{ formatRupiah(row.total) }}</b></td>
          </tr>
          <tr v-if="!reportPrint.data.rows.length">
            <td colspan="7" class="report-empty">Tidak ada transaksi pada filter ini.</td>
          </tr>
        </tbody>
      </table>

      <div class="report-foot">
        <div class="report-summary">
          <div class="report-summary-item"><span>Transaksi Aktif</span><b>{{ reportPrint.data.summary.activeTransactions }}</b></div>
          <div class="report-summary-item"><span>Dibatalkan</span><b>{{ reportPrint.data.summary.cancelled }}</b></div>
          <div class="report-summary-item"><span>Item Terjual</span><b>{{ reportPrint.data.summary.itemsSold }}</b></div>
          <div class="report-summary-item"><span>Total Omzet</span><b>{{ formatRupiah(reportPrint.data.summary.revenue) }}</b></div>
        </div>
        <div class="report-note">Catatan: transaksi berstatus Dibatalkan tidak dihitung dalam total omzet dan item terjual.</div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.report-sheet {
  color: #111827;
  background: #fff;
  font-family: 'Segoe UI', system-ui, -apple-system, Arial, sans-serif;
  font-size: 10.5px;
  line-height: 1.45;
  page: sales-report;
}

@page sales-report {
  size: A4 landscape;
  margin: 12mm;
}

.report-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  border-bottom: 2px solid #111827;
  padding-bottom: 10px;
  margin-bottom: 12px;
}

.report-store {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.report-addr {
  font-size: 10px;
  color: #4b5563;
}

.report-title-wrap {
  text-align: right;
}

.report-title {
  font-size: 15px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #1d4ed8;
}

.report-meta-line {
  font-size: 10px;
  color: #4b5563;
}

.report-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  padding: 8px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: #f8fafc;
  margin-bottom: 12px;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.report-summary-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.report-summary-item span {
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #6b7280;
}

.report-summary-item b {
  font-size: 11px;
  color: #111827;
}

.report-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 14px;
}

.report-table th {
  text-align: left;
  font-size: 9.5px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #374151;
  border-bottom: 1.5px solid #111827;
  padding: 6px 5px;
  background: #f3f4f6;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.report-table td {
  padding: 6px 5px;
  border-bottom: 1px solid #e5e7eb;
  vertical-align: top;
  word-break: break-word;
}

.report-table tr {
  break-inside: avoid;
  page-break-inside: avoid;
}

.report-table .r {
  text-align: right;
  white-space: nowrap;
}

.report-sub {
  font-size: 9px;
  color: #6b7280;
}

.report-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 1px 0;
}

.report-item-calc {
  white-space: nowrap;
  color: #4b5563;
  font-size: 9.5px;
}

.report-empty {
  text-align: center;
  color: #6b7280;
  padding: 16px 8px;
}

.report-foot {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed #9ca3af;
}

.report-note {
  font-size: 9.5px;
  color: #6b7280;
}
</style>
