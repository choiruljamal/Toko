import { reactive } from 'vue'
import { loadLocal, saveLocal } from '../utils/format'

const savedSession = loadLocal('auth', null) || { loggedIn: false, id: '', name: '', email: '', phone: '', role: 'user' }

export const DEMO_ACCOUNTS = [
  { role: 'admin', label: 'Admin (Kasir)', email: 'admin@jamalelektronikstore.id', password: 'admin123', desc: 'Kasir: transaksi langsung (POS), konfirmasi bayar, proses pesanan, & cek stok' },
  { role: 'operator', label: 'Operator (Bos / Owner)', email: 'operator@jamalelektronikstore.id', password: 'operator123', desc: 'Bos: laporan omzet & penjualan, kelola produk, akun kasir & user, serta promo' },
  { role: 'user', label: 'User (Pelanggan)', email: 'user@jamalelektronikstore.id', password: 'user123', desc: 'Belanja katalog, keranjang, checkout, dan riwayat pesanan' },
]

const seededUsers = [
  { id: 'u-admin', name: 'Kasir Jamal', email: 'admin@jamalelektronikstore.id', password: 'admin123', phone: '+62 811-0000-0001', role: 'admin', createdAt: new Date().toISOString() },
  { id: 'u-operator', name: 'Bos Jamal', email: 'operator@jamalelektronikstore.id', password: 'operator123', phone: '+62 811-0000-0002', role: 'operator', createdAt: new Date().toISOString() },
  { id: 'u-user', name: 'User Jamal', email: 'user@jamalelektronikstore.id', password: 'user123', phone: '+62 811-0000-0003', role: 'user', createdAt: new Date().toISOString() },
  { id: 'u-demo1', name: 'Rina Kusuma', email: 'rina@example.com', password: 'user123', phone: '+62 812-1111-2222', role: 'user', createdAt: new Date(Date.now() - 86400000 * 30).toISOString() },
  { id: 'u-demo2', name: 'Dani Firmansyah', email: 'dani@example.com', password: 'user123', phone: '+62 812-3333-4444', role: 'user', createdAt: new Date(Date.now() - 86400000 * 14).toISOString() },
]

function restoreUsers(saved) {
  if (!Array.isArray(saved) || !saved.length) return seededUsers.map((u) => ({ ...u }))
  const seededByEmail = new Map(seededUsers.map((u) => [u.email.toLowerCase(), u]))
  const list = saved.map((u) => {
    const seeded = seededByEmail.get(String(u.email || '').toLowerCase())
    const mergedName =
      u.id === 'u-admin' && u.name === 'Admin Jamal'
        ? 'Kasir Jamal'
        : u.id === 'u-operator' && u.name === 'Operator Jamal'
          ? 'Bos Jamal'
          : u.name
    return {
      ...seeded,
      ...u,
      name: mergedName || seeded?.name || 'Pengguna',
      password: u.password || seeded?.password || 'user123',
      role: u.role || seeded?.role || 'user',
    }
  })
  for (const s of seededUsers) {
    if (!list.some((u) => String(u.email || '').toLowerCase() === s.email.toLowerCase())) {
      list.push({ ...s })
    }
  }
  return list
}

const savedUsers = loadLocal('users', null)

export const users = reactive({
  list: restoreUsers(savedUsers),
})

export const auth = reactive({ ...savedSession })

function persistSession() {
  saveLocal('auth', { loggedIn: auth.loggedIn, id: auth.id || '', name: auth.name, email: auth.email, phone: auth.phone, role: auth.role, avatar: auth.avatar || '' })
}

function persistUsers() {
  saveLocal('users', users.list)
}

persistUsers()

export function login(role, { id, name, email, phone, avatar } = {}) {
  auth.loggedIn = true
  auth.id = id || ''
  auth.role = role
  auth.name = name || (email ? email.split('@')[0] : 'Pengguna')
  auth.email = email || ''
  auth.phone = phone || ''
  auth.avatar = avatar || ''
  persistSession()
  return true
}

export function authenticate(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanPassword = String(password || '')
  if (!cleanEmail || !cleanPassword) {
    return { ok: false, msg: 'Email dan password wajib diisi.' }
  }
  const user = users.list.find((u) => String(u.email || '').toLowerCase() === cleanEmail)
  if (!user || String(user.password || '') !== cleanPassword) {
    return { ok: false, msg: 'Email atau password tidak sesuai.' }
  }
  login(user.role || 'user', user)
  return { ok: true, user }
}

export function register({ name, email, phone, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase()
  if (!name || !cleanEmail || !password) return { ok: false, msg: 'Nama, email, dan password wajib diisi.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, msg: 'Format email tidak valid.' }
  if (users.list.some((u) => String(u.email || '').toLowerCase() === cleanEmail)) return { ok: false, msg: 'Email sudah terdaftar.' }
  const newUser = {
    id: 'u-' + Date.now().toString(36),
    name: name.trim(),
    email: cleanEmail,
    phone: phone || '',
    password,
    role: 'user',
    createdAt: new Date().toISOString(),
  }
  users.list.push(newUser)
  persistUsers()
  login('user', newUser)
  return { ok: true, msg: 'Akun berhasil dibuat.' }
}

export function logout() {
  auth.loggedIn = false
  auth.id = ''
  auth.name = ''
  auth.email = ''
  auth.phone = ''
  auth.role = 'user'
  auth.avatar = ''
  persistSession()
}

export function createManagedUser({ name, email, phone, role, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase()
  if (!String(name || '').trim()) return { ok: false, msg: 'Nama lengkap wajib diisi.' }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, msg: 'Format email tidak valid.' }
  if (!password || String(password).length < 6) return { ok: false, msg: 'Password minimal 6 karakter.' }
  if (users.list.some((u) => String(u.email || '').toLowerCase() === cleanEmail)) return { ok: false, msg: 'Email sudah terdaftar.' }
  const safeRole = ['admin', 'operator', 'user'].includes(role) ? role : 'user'
  const created = {
    id: 'u-' + Date.now().toString(36),
    name: name.trim(),
    email: cleanEmail,
    phone: String(phone || '').trim(),
    password: String(password),
    role: safeRole,
    createdAt: new Date().toISOString(),
  }
  users.list.push(created)
  persistUsers()
  return { ok: true, user: created }
}

export function updateUser(id, patch) {
  const target = users.list.find((u) => u.id === id)
  if (!target) return { ok: false, msg: 'Akun tidak ditemukan.' }
  if (patch.email) {
    const cleanEmail = String(patch.email).trim().toLowerCase()
    const duplicate = users.list.find((u) => u.id !== id && String(u.email || '').toLowerCase() === cleanEmail)
    if (duplicate) return { ok: false, msg: 'Email sudah digunakan akun lain.' }
    target.email = cleanEmail
  }
  if (patch.name !== undefined) target.name = String(patch.name).trim() || target.name
  if (patch.phone !== undefined) target.phone = String(patch.phone).trim()
  if (patch.role && ['admin', 'operator', 'user'].includes(patch.role)) target.role = patch.role
  if (patch.password && String(patch.password).length >= 6) target.password = String(patch.password)
  persistUsers()
  if (auth.loggedIn && auth.email.toLowerCase() === target.email.toLowerCase()) {
    auth.name = target.name
    auth.phone = target.phone
    auth.role = target.role
    persistSession()
  }
  return { ok: true, user: target }
}

export function updateProfile({ name, email, phone, password, avatar } = {}) {
  const cleanName = String(name || '').trim()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanPhone = String(phone || '').trim()
  if (!cleanName) return { ok: false, msg: 'Nama lengkap wajib diisi.' }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, msg: 'Format email tidak valid.' }
  const currentEmail = String(auth.email || '').toLowerCase()
  const target =
    users.list.find((u) => auth.id && u.id === auth.id) ||
    users.list.find((u) => String(u.email || '').toLowerCase() === currentEmail)
  if (!target) return { ok: false, msg: 'Akun tidak ditemukan.' }
  if (users.list.some((u) => u.id !== target.id && String(u.email || '').toLowerCase() === cleanEmail)) {
    return { ok: false, msg: 'Email sudah digunakan akun lain.' }
  }
  if (password !== undefined && String(password) !== '') {
    if (String(password).length < 6) return { ok: false, msg: 'Password baru minimal 6 karakter.' }
    target.password = String(password)
  }
  const nextAvatar = avatar !== undefined ? String(avatar || '') : target.avatar || ''
  target.name = cleanName
  target.email = cleanEmail
  target.phone = cleanPhone
  target.avatar = nextAvatar
  persistUsers()

  auth.id = target.id
  auth.name = cleanName
  auth.email = cleanEmail
  auth.phone = cleanPhone
  auth.avatar = nextAvatar
  persistSession()
  return { ok: true, user: target }
}

export function addUser(partial) {
  users.list.push({ id: 'u-' + Date.now().toString(36), createdAt: new Date().toISOString(), role: 'user', password: 'user123', ...partial })
  persistUsers()
}

export function removeUser(id) {
  const i = users.list.findIndex((u) => u.id === id)
  if (i >= 0) users.list.splice(i, 1)
  persistUsers()
}

export function resetUsers() {
  users.list.splice(0, users.list.length, ...seededUsers.map((u) => ({ ...u })))
  persistUsers()
}
