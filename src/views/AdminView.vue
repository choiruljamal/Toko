<script setup>
import { ref, reactive, computed, watch, onUnmounted } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { orders, createOrder, updateOrderStatus, setShippingInfo, ORDER_STATUSES, cancelOrder, isBankPaymentMethod } from '../store/orders'
import { catalog, categories, adjustStock, addProduct, updateProduct, deleteProduct, categoryName, addPromo, deletePromo } from '../store/catalog'
import { auth, logout } from '../store/auth'
import { toast } from '../store/toasts'
import { buildOrderReceipt, buildPosReceipt, printReceipt as printReceiptSheet } from '../store/receipt'
import LoginForm from '../components/LoginForm.vue'
import ProfileModal from '../components/ProfileModal.vue'
import ProductArt from '../components/ProductArt.vue'
import QrisCodeCard from '../components/QrisCodeCard.vue'
import { formatRupiah, formatDateTime, initials, productImage } from '../utils/format'
import { couriers } from '../data/products'

const router = useRouter()
const tab = ref('kasir')
const profileOpen = ref(false)
const profileModalOpen = ref(false)

const navItems = [
  { key: 'kasir', label: 'Kasir (Transaksi)' },
  { key: 'produk', label: 'Kelola Produk' },
  { key: 'pesanan', label: 'Konfirmasi Pesanan' },
  { key: 'stok', label: 'Stok Barang' },
  { key: 'promo', label: 'Promo & Voucher' },
  { key: 'riwayat', label: 'Riwayat Transaksi' },
]

const pageTitle = computed(() => navItems.find((n) => n.key === tab.value)?.label || 'Admin')

function handleLogout() {
  logout()
  profileOpen.value = false
  toast.success('Anda berhasil keluar.')
  router.push('/')
}

/* ---------------- KASIR / POS LANGSUNG ---------------- */
const posSearch = ref('')
const posCategory = ref('')
const posItems = ref([])
const posCustomer = reactive({ name: '', phone: '', note: '' })
const posPayment = ref('Tunai')
const posCashPaid = ref(0)
const lastReceipt = ref(null)

const posPayments = ['Tunai', 'QRIS', 'Transfer Bank', 'Kartu Debit/Kredit']

const posProducts = computed(() => {
  let list = [...catalog.products]
  if (posCategory.value) list = list.filter((p) => p.category === posCategory.value)
  const q = posSearch.value.trim().toLowerCase()
  if (q) list = list.filter((p) => (p.name + ' ' + p.brand + ' ' + p.id).toLowerCase().includes(q))
  return list
})

const posTotal = computed(() => posItems.value.reduce((sum, item) => sum + item.price * item.qty, 0))
const posItemCount = computed(() => posItems.value.reduce((sum, item) => sum + item.qty, 0))
const posChange = computed(() => {
  if (posPayment.value !== 'Tunai') return 0
  return Math.max(0, (Number(posCashPaid.value) || 0) - posTotal.value)
})

function addPosItem(p) {
  if ((Number(p.stock) || 0) <= 0) {
    toast.error(`Stok ${p.name} habis.`)
    return
  }
  const existing = posItems.value.find((i) => i.productId === p.id)
  if (existing) {
    if (existing.qty >= (Number(p.stock) || 0)) {
      toast.warn(`Stok ${p.name} hanya tersisa ${p.stock}.`)
      return
    }
    existing.qty++
  } else {
    posItems.value.push({
      productId: p.id,
      name: p.name,
      brand: p.brand || '',
      category: p.category,
      price: Number(p.price) || 0,
      originalPrice: Number(p.originalPrice) || Number(p.price) || 0,
      image: productImage(p),
      qty: 1,
    })
  }
}

function changePosQty(item, delta) {
  const product = catalog.products.find((p) => p.id === item.productId)
  const maxStock = Number(product?.stock) || item.qty
  const next = item.qty + delta
  if (next <= 0) {
    posItems.value = posItems.value.filter((i) => i.productId !== item.productId)
    return
  }
  if (next > maxStock) {
    toast.warn(`Maksimal stok tersedia: ${maxStock}.`)
    return
  }
  item.qty = next
}

function clearPos() {
  posItems.value = []
  posCustomer.name = ''
  posCustomer.phone = ''
  posCustomer.note = ''
  posCashPaid.value = 0
  notaOrderId.value = ''
}

/* ---------------- NOTA OTOMATIS DARI PESANAN SELESAI ---------------- */
const notaOrderId = ref('')
let lastAutoNotaId = ''

function isPosOrder(order) {
  if (!order) return false
  if (order.source === 'pos') return true
  return /^transaksi kasir\b/i.test(String(order.customer?.note || order.note || '').trim())
}

const completedOrders = computed(() =>
  orders.list
    .filter((o) => o.status === 'Selesai' && !isPosOrder(o))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
)

function mapPaymentToPos(method) {
  const m = String(method || '')
  if (/qris/i.test(m)) return 'QRIS'
  if (/cod|tunai/i.test(m)) return 'Tunai'
  if (/kartu|kredit|debit|cicilan/i.test(m)) return 'Kartu Debit/Kredit'
  return 'Transfer Bank'
}

function loadOrderToNota(order, { silent = false } = {}) {
  if (!order) return
  posItems.value = (order.items || []).map((item) => ({
    productId: item.productId,
    name: item.name,
    brand: item.brand || '',
    category: item.category || 'smartphone',
    price: Number(item.price) || 0,
    originalPrice: Number(item.originalPrice) || Number(item.price) || 0,
    image: productImage(item),
    qty: Math.max(1, Number(item.qty) || 1),
  }))
  posCustomer.name = order.customer?.name || ''
  posCustomer.phone = order.customer?.phone || ''
  posCustomer.note = order.customer?.note || `Pesanan selesai ${order.id}`
  posPayment.value = mapPaymentToPos(order.paymentMethod)
  posCashPaid.value = Number(order.totals?.grandTotal || 0) || posTotal.value
  notaOrderId.value = order.id
  lastAutoNotaId = order.id
  if (!silent) toast.info(`Nota terisi otomatis dari pesanan ${order.id}.`)
}

function onSelectNotaOrder(id) {
  const order = completedOrders.value.find((o) => o.id === id)
  if (order) loadOrderToNota(order)
}

watch(
  completedOrders,
  (list) => {
    const latest = list[0]
    if (!latest || latest.id === lastAutoNotaId) return
    loadOrderToNota(latest, { silent: tab.value !== 'kasir' })
  },
  { immediate: true },
)

watch(tab, (value) => {
  if (value === 'kasir' && !posItems.value.length && completedOrders.value.length) {
    loadOrderToNota(completedOrders.value[0], { silent: true })
  }
})

function submitPosTransaction() {
  if (!posItems.value.length) {
    toast.error('Pilih minimal satu produk untuk transaksi kasir.')
    return
  }
  if (posPayment.value === 'Tunai' && Number(posCashPaid.value) > 0 && Number(posCashPaid.value) < posTotal.value) {
    toast.error('Uang tunai kurang dari total belanja.')
    return
  }

  const order = createOrder({
    customer: {
      name: posCustomer.name.trim() || 'Pelanggan Toko',
      email: 'kasir@jamalelektronikstore.id',
      phone: posCustomer.phone.trim() || '-',
      address: 'Pembelian Langsung di Toko',
      city: 'Bandung',
      postalCode: '40111',
      note: posCustomer.note.trim() || `Diproses oleh Kasir: ${auth.name || 'Kasir'}`,
    },
    shippingMethod: 'regular',
    paymentMethod: posPayment.value,
    items: posItems.value.map((i) => ({ ...i })),
    totals: {
      subtotal: posTotal.value,
      productSavings: 0,
      voucherDiscount: 0,
      bundleDiscount: 0,
      shipping: 0,
      shippingSaved: 0,
      shippingFree: true,
      savings: 0,
      grandTotal: posTotal.value,
    },
    note: posCustomer.note.trim() || `Transaksi Kasir (${auth.name || 'Admin'})`,
    userEmail: 'kasir@jamalelektronikstore.id',
    userName: posCustomer.name.trim() || 'Pelanggan Toko',
    source: 'pos',
  })

  updateOrderStatus(order.id, 'Selesai')
  for (const item of posItems.value) {
    adjustStock(item.productId, -item.qty)
  }

  lastReceipt.value = {
    id: order.id,
    createdAt: order.createdAt,
    cashier: auth.name || 'Kasir',
    customerName: order.customer.name,
    paymentMethod: posPayment.value,
    items: posItems.value.map((i) => ({ ...i })),
    total: posTotal.value,
    paid: posPayment.value === 'Tunai' ? Number(posCashPaid.value) || posTotal.value : posTotal.value,
    change: posPayment.value === 'Tunai' && Number(posCashPaid.value) > posTotal.value ? Number(posCashPaid.value) - posTotal.value : 0,
  }

  clearPos()
  toast.success(`Transaksi ${order.id} selesai diproses!`)
}

function printLastReceipt() {
  if (!lastReceipt.value) {
    toast.error('Belum ada struk transaksi untuk dicetak.')
    return
  }
  printReceiptSheet(buildPosReceipt(lastReceipt.value))
}

function printOrderNota(order) {
  if (!order) return
  printReceiptSheet(buildOrderReceipt(order))
}

function printPosNota() {
  if (!posItems.value.length) {
    toast.error('Nota masih kosong.')
    return
  }
  const isCash = posPayment.value === 'Tunai'
  printReceiptSheet(
    buildPosReceipt({
      id: notaOrderId.value || 'NOTA-KASIR',
      createdAt: new Date().toISOString(),
      cashier: auth.name || 'Kasir',
      customerName: posCustomer.name.trim() || 'Pelanggan Toko',
      paymentMethod: posPayment.value,
      items: posItems.value,
      total: posTotal.value,
      paid: isCash ? Number(posCashPaid.value) || posTotal.value : posTotal.value,
      change: isCash ? posChange.value : 0,
    }),
  )
}

/* ---------------- KELOLA PRODUK (TAMBAH / EDIT / HAPUS) ---------------- */
const productSearch = ref('')
const productCategory = ref('')

const filteredProducts = computed(() => {
  let list = [...catalog.products]
  if (productCategory.value) list = list.filter((p) => p.category === productCategory.value)
  const q = productSearch.value.trim().toLowerCase()
  if (q) list = list.filter((p) => (p.name + ' ' + p.brand + ' ' + p.id).toLowerCase().includes(q))
  return list
})

const emptyProductForm = () => ({
  name: '', brand: 'Jamal', category: 'smartphone', price: 0, originalPrice: null, stock: 10,
  badge: '', tagline: '', description: '', image: '', isNew: true, featured: false, flashSale: false,
  colors: [], variants: [],
})

const productForm = reactive(emptyProductForm())
const editingId = ref(null)
const productFormOpen = ref(false)

function colorVariantName(c) {
  if (typeof c === 'string') return c
  return String(c?.name || c?.label || c?.value || c?.title || c?.color || '').trim()
}

function productVariantName(v) {
  if (typeof v === 'string') return v
  return String(v?.name || v?.label || v?.value || v?.title || '').trim()
}

function productColorNames(p) {
  return Array.isArray(p?.colors) ? p.colors.map(colorVariantName).filter(Boolean) : []
}

function productVariantNames(p) {
  return Array.isArray(p?.variants) ? p.variants.map(productVariantName).filter(Boolean) : []
}

function normalizeOptionNumber(value) {
  if (value === '' || value === null || value === undefined) return null
  const n = Number(value)
  return Number.isFinite(n) ? Math.max(0, n) : null
}

function toColorRow(c) {
  if (typeof c === 'string') return { name: c, swatch: '', stock: '', price: '', image: '', sku: '', originalPrice: '' }
  return {
    name: colorVariantName(c),
    swatch: c?.swatch || c?.hex || c?.colorCode || c?.colorHex || '',
    stock: c?.stock ?? c?.stok ?? c?.quantity ?? '',
    price: c?.price ?? c?.salePrice ?? c?.harga ?? '',
    image: c?.image || c?.imageUrl || c?.img || c?.photo || c?.thumbnail || '',
    sku: c?.sku || c?.code || c?.id || '',
    originalPrice: c?.originalPrice ?? c?.priceBeforeDiscount ?? c?.hargaAsli ?? '',
  }
}

function toVariantRow(v) {
  if (typeof v === 'string') return { name: v, stock: '', price: '' }
  return {
    name: productVariantName(v),
    stock: v?.stock ?? v?.stok ?? v?.quantity ?? '',
    price: v?.price ?? v?.salePrice ?? v?.harga ?? '',
  }
}

function buildColorPayload(rows, existing = []) {
  const seen = new Set()
  const out = []
  for (const row of Array.isArray(rows) ? rows : []) {
    const name = String(row?.name ?? row ?? '').trim()
    if (!name || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    const prevRaw = existing.find((c) => colorVariantName(c) === name)
    const prev = prevRaw && typeof prevRaw === 'object' ? prevRaw : {}
    const item = { name }
    const swatch = String(row?.swatch ?? '').trim()
    if (swatch) item.swatch = swatch
    const stock = normalizeOptionNumber(row?.stock)
    if (stock !== null) item.stock = stock
    const price = normalizeOptionNumber(row?.price)
    if (price !== null) item.price = price
    const originalPrice = normalizeOptionNumber(prev.originalPrice)
    if (originalPrice !== null) item.originalPrice = originalPrice
    if (prev.image) item.image = prev.image
    if (prev.sku) item.sku = prev.sku
    out.push(item)
  }
  return out
}

function buildVariantPayload(rows) {
  const seen = new Set()
  const out = []
  for (const row of Array.isArray(rows) ? rows : []) {
    const name = String(row?.name ?? row ?? '').trim()
    if (!name || seen.has(name.toLowerCase())) continue
    seen.add(name.toLowerCase())
    const item = { name }
    const stock = normalizeOptionNumber(row?.stock)
    if (stock !== null) item.stock = stock
    const price = normalizeOptionNumber(row?.price)
    if (price !== null) item.price = price
    out.push(item)
  }
  return out
}

function optionSummary(list, nameFn) {
  return (Array.isArray(list) ? list : [])
    .map((item) => {
      const name = nameFn(item)
      if (!name) return ''
      const bits = []
      if (item && typeof item === 'object') {
        if (item.price != null) bits.push(formatRupiah(item.price))
        if (item.stock != null) bits.push('stok ' + item.stock)
      }
      return bits.length ? `${name} (${bits.join(', ')})` : name
    })
    .filter(Boolean)
    .join(', ')
}

function colorSummary(p) {
  return optionSummary(p?.colors, colorVariantName)
}

function variantSummary(p) {
  return optionSummary(p?.variants, productVariantName)
}

function addColorRow() {
  productForm.colors.push({ name: '', swatch: '', stock: '', price: '', image: '', sku: '', originalPrice: '' })
}

function removeColorRow(index) {
  productForm.colors.splice(index, 1)
}

function addVariantRow() {
  productForm.variants.push({ name: '', stock: '', price: '' })
}

function removeVariantRow(index) {
  productForm.variants.splice(index, 1)
}

function startAddProduct() {
  Object.assign(productForm, emptyProductForm())
  editingId.value = null
  productFormOpen.value = true
}

function startEditProduct(p) {
  Object.assign(productForm, {
    name: p.name, brand: p.brand || '', category: p.category, price: p.price, originalPrice: p.originalPrice ?? null,
    stock: p.stock ?? 0, badge: p.badge || '', tagline: p.tagline || '', description: p.description || '', image: productImage(p),
    isNew: !!p.isNew, featured: !!p.featured, flashSale: !!p.flashSale,
    colors: (Array.isArray(p.colors) ? p.colors : []).map(toColorRow),
    variants: (Array.isArray(p.variants) ? p.variants : []).map(toVariantRow),
  })
  editingId.value = p.id
  productFormOpen.value = true
}

function cancelProductForm() {
  productFormOpen.value = false
  editingId.value = null
}

const MAX_IMAGE_BYTES = 1024 * 1024
const imageDragOver = ref(false)

function isImageFile(file) {
  const type = file?.type || ''
  if (type.startsWith('image/')) return true
  const name = file?.name || ''
  return !type && /\.(png|jpe?g|gif|webp|avif|svg)$/i.test(name)
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('read-error'))
    reader.readAsDataURL(file)
  })
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('image-error'))
    img.src = src
  })
}

function estimateDataURLBytes(dataURL) {
  const base64 = String(dataURL || '').split(',')[1] || ''
  return Math.ceil((base64.length * 3) / 4)
}

async function compressImageDataURL(dataURL, maxBytes = MAX_IMAGE_BYTES) {
  const img = await loadImageElement(dataURL)
  let maxDimension = 1200
  let output = ''
  while (maxDimension >= 320) {
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas-error')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    let quality = 0.85
    while (quality >= 0.4) {
      output = canvas.toDataURL('image/jpeg', quality)
      if (estimateDataURLBytes(output) <= maxBytes) return output
      quality -= 0.1
    }
    maxDimension = Math.round(maxDimension * 0.75)
  }
  return output
}

async function imageFileToDataURL(file) {
  const original = await readFileAsDataURL(file)
  if ((file?.size || 0) <= MAX_IMAGE_BYTES) return original
  if (file?.type === 'image/svg+xml' || file?.type === 'image/gif') return original
  return await compressImageDataURL(original)
}

async function setImageFromFile(file) {
  if (!file) return
  if (!isImageFile(file)) { toast.error('File harus berupa gambar.'); return }
  try {
    productForm.image = await imageFileToDataURL(file)
  } catch {
    toast.error('Gagal membaca gambar.')
  }
}

function handleImageUpload(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file) return
  setImageFromFile(file)
}

function normalizeImageUrl(url) {
  const value = String(url || '').trim()
  if (value.startsWith('//')) return 'https:' + value
  return value
}

function isSafeImageUrl(url) {
  const normalized = normalizeImageUrl(url)
  if (!normalized) return false
  if (normalized.startsWith('data:image/')) return true
  if (normalized.startsWith('blob:')) return true
  try {
    const parsed = new URL(normalized)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function pickImageUrl(url) {
  const normalized = normalizeImageUrl(url)
  if (!isSafeImageUrl(normalized)) return false
  productForm.image = normalized
  return true
}

function firstSrcsetUrl(srcset) {
  return String(srcset || '').split(',')[0]?.trim().split(/\s+/)[0] || ''
}

function firstUriListValue(value) {
  return String(value || '')
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith('#')) || ''
}

function extractImageUrlFromHtml(html) {
  if (!html) return ''
  try {
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const img = doc.querySelector('img')
    if (!img) return ''
    let src = img.getAttribute('src') || img.getAttribute('data-src') || ''
    if (!src) src = firstSrcsetUrl(img.getAttribute('srcset') || img.getAttribute('data-srcset') || '')
    if (!src) return ''
    if (src.startsWith('data:') || src.startsWith('blob:') || /^([a-z][a-z\d+.-]*:)?\/\//i.test(src)) return src
    const base = doc.querySelector('base')?.getAttribute('href') || ''
    if (base) {
      try { return new URL(src, base).href } catch { return src }
    }
    return src
  } catch {
    return ''
  }
}

function getTransferFiles(dt) {
  const files = Array.from(dt?.files || [])
  if (files.length) return files
  return Array.from(dt?.items || [])
    .filter((item) => item.kind === 'file')
    .map((item) => item.getAsFile?.())
    .filter(Boolean)
}

function getTransferImageFile(dt) {
  return getTransferFiles(dt).find((file) => isImageFile(file)) || null
}

async function pickImageFromTransfer(dt) {
  if (!dt) return false
  const files = getTransferFiles(dt)
  if (files.length) {
    const image = files.find((file) => isImageFile(file))
    if (!image) { toast.error('File harus berupa gambar.'); return true }
    await setImageFromFile(image)
    return true
  }

  const htmlImage = extractImageUrlFromHtml(dt.getData?.('text/html') || '')
  if (htmlImage && pickImageUrl(htmlImage)) return true

  const uriList = firstUriListValue(dt.getData?.('text/uri-list') || '')
  if (uriList && pickImageUrl(uriList)) return true

  const mozUrl = firstUriListValue(dt.getData?.('text/x-moz-url') || '')
  if (mozUrl && pickImageUrl(mozUrl)) return true

  const plain = (dt.getData?.('text/plain') || '').trim()
  if (plain && pickImageUrl(plain)) return true

  const urlData = (dt.getData?.('URL') || '').trim()
  if (urlData && pickImageUrl(urlData)) return true

  return false
}

function onImageDragOver(event) {
  event.preventDefault()
  imageDragOver.value = true
}

function onImageDragLeave(event) {
  if (event.currentTarget?.contains(event.relatedTarget)) return
  imageDragOver.value = false
}

async function onImageDrop(event) {
  event.preventDefault()
  imageDragOver.value = false
  await pickImageFromTransfer(event.dataTransfer)
}

async function onImagePaste(event) {
  if (!productFormOpen.value) return
  const dt = event.clipboardData
  if (!dt) return

  const imageFile = getTransferImageFile(dt)
  if (imageFile) {
    event.preventDefault()
    await setImageFromFile(imageFile)
    return
  }

  const target = event.target
  const tagName = target?.tagName?.toLowerCase()
  const isEditable = tagName === 'input' || tagName === 'textarea' || tagName === 'select' || target?.isContentEditable
  const isImageUrlField = target?.id === 'product-image-url'
  if (isEditable && !isImageUrlField) return

  if (await pickImageFromTransfer(dt)) event.preventDefault()
}

async function pasteImageFromClipboard() {
  if (!navigator.clipboard?.read) {
    toast.info('Tekan Ctrl+V untuk menempel gambar dari browser.')
    return
  }
  try {
    const items = await navigator.clipboard.read()
    for (const item of items) {
      const imageType = item.types.find((type) => type.startsWith('image/'))
      if (imageType) {
        const blob = await item.getType(imageType)
        await setImageFromFile(blob)
        return
      }
    }
    for (const item of items) {
      if (item.types.includes('text/html')) {
        const html = await (await item.getType('text/html')).text()
        const url = extractImageUrlFromHtml(html)
        if (url && pickImageUrl(url)) return
      }
      if (item.types.includes('text/uri-list')) {
        const url = firstUriListValue(await (await item.getType('text/uri-list')).text())
        if (url && pickImageUrl(url)) return
      }
      if (item.types.includes('text/plain')) {
        const text = (await (await item.getType('text/plain')).text()).trim()
        if (text && pickImageUrl(text)) return
      }
    }
    toast.error('Clipboard tidak berisi gambar.')
  } catch {
    toast.error('Tidak bisa membaca clipboard. Tekan Ctrl+V untuk menempel gambar.')
  }
}

watch(productFormOpen, (open) => {
  if (open) document.addEventListener('paste', onImagePaste)
  else document.removeEventListener('paste', onImagePaste)
})

onUnmounted(() => document.removeEventListener('paste', onImagePaste))

function saveProduct() {
  if (!productForm.name.trim()) { toast.error('Nama produk wajib diisi.'); return }
  if (!(Number(productForm.price) >= 0)) { toast.error('Harga tidak valid.'); return }
  const currentProduct = editingId.value ? catalog.products.find((p) => p.id === editingId.value) : null
  const payload = {
    name: productForm.name.trim(),
    brand: productForm.brand || '',
    category: productForm.category,
    price: Number(productForm.price) || 0,
    originalPrice: productForm.originalPrice === '' || productForm.originalPrice === null ? null : Number(productForm.originalPrice),
    stock: Math.max(0, Number(productForm.stock) || 0),
    badge: productForm.badge || '',
    tagline: productForm.tagline || '',
    description: productForm.description || '',
    image: productForm.image || '',
    isNew: !!productForm.isNew,
    featured: !!productForm.featured,
    flashSale: !!productForm.flashSale,
    colors: buildColorPayload(productForm.colors, currentProduct?.colors || []),
    variants: buildVariantPayload(productForm.variants),
  }
  if (payload.originalPrice != null && !(payload.originalPrice > payload.price)) payload.originalPrice = null
  if (editingId.value) {
    updateProduct(editingId.value, payload)
    toast.success('Produk diperbarui.')
  } else {
    addProduct(payload)
    toast.success('Produk baru ditambahkan.')
  }
  productFormOpen.value = false
  editingId.value = null
}

function handleDeleteProduct(p) {
  if (!confirm(`Hapus produk "${p.name}"?`)) return
  deleteProduct(p.id)
  toast.success('Produk dihapus.')
}

/* ---------------- PESANAN ONLINE ---------------- */
const views = {
  pesanan: ORDER_STATUSES.map((s) => s.key),
  riwayat: ['Selesai', 'Dibatalkan'],
}

const search = ref('')
const statusFilter = ref('')

const sortedOrders = computed(() => [...orders.list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)))

const tabOrders = computed(() => {
  let list = sortedOrders.value
  if (views[tab.value]) list = list.filter((o) => views[tab.value].includes(o.status))
  if (statusFilter.value) list = list.filter((o) => o.status === statusFilter.value)
  const q = search.value.trim().toLowerCase()
  if (q) list = list.filter((o) => (o.id + ' ' + (o.customer?.name || '') + ' ' + (o.customer?.phone || '')).toLowerCase().includes(q))
  return list
})

const stats = computed(() => {
  const today = new Date().toDateString()
  const list = orders.list
  const onlineOrders = list.filter((o) => !isPosOrder(o))
  const todayPosOrders = list.filter(
    (o) => isPosOrder(o) && new Date(o.createdAt).toDateString() === today && o.status !== 'Dibatalkan',
  )
  const todayPosRevenue = todayPosOrders.reduce((sum, o) => sum + (o.totals?.grandTotal || 0), 0)

  return {
    todayPosRevenue,
    todayPosCount: todayPosOrders.length,
    waitingPayment: onlineOrders.filter((o) => o.status === 'Menunggu Pembayaran' && !isBankPaymentMethod(o.paymentMethod)).length,
    toProcess: onlineOrders.filter((o) => ['Dibayar', 'Diproses', 'Dikemas'].includes(o.status)).length,
    lowStock: catalog.products.filter((p) => (Number(p.stock) || 0) <= 5).length,
  }
})

function statusClass(status) {
  return 'status-' + String(status).replace(/\s+/g, '-')
}

function markPaid(order) {
  updateOrderStatus(order.id, 'Dibayar')
  toast.success(`Pembayaran ${order.id} dikonfirmasi.`)
}
function startProcess(order) {
  updateOrderStatus(order.id, 'Diproses')
  toast.success(`Pesanan ${order.id} mulai diproses.`)
}
function markPacked(order) {
  updateOrderStatus(order.id, 'Dikemas')
  toast.success(`Pesanan ${order.id} siap dikirim.`)
}
function complete(order) {
  updateOrderStatus(order.id, 'Selesai')
  toast.success(`Pesanan ${order.id} selesai.`)
}

function handleCancel(order) {
  if (!confirm(`Batalkan pesanan ${order.id}?`)) return
  cancelOrder(order.id)
  toast.success('Pesanan dibatalkan.')
}

const shippingDrafts = reactive({})

function getDraft(orderId) {
  if (!shippingDrafts[orderId]) shippingDrafts[orderId] = { courier: couriers[0], trackingNumber: '' }
  return shippingDrafts[orderId]
}

function ship(order) {
  const draft = getDraft(order.id)
  if (!draft.trackingNumber.trim()) {
    toast.error('Masukkan nomor resi pengiriman.')
    return
  }
  setShippingInfo(order.id, { courier: draft.courier, trackingNumber: draft.trackingNumber.trim(), shippedAt: new Date().toISOString() })
  updateOrderStatus(order.id, 'Dikirim')
  toast.success(`${order.id} dikirim via ${draft.courier}.`)
}

/* ---------------- STOK BARANG ---------------- */
const inventorySearch = ref('')
const inventoryCategory = ref('')

const filteredInventory = computed(() => {
  const q = inventorySearch.value.trim().toLowerCase()
  let list = [...catalog.products]
  if (inventoryCategory.value) list = list.filter((p) => p.category === inventoryCategory.value)
  if (q) list = list.filter((p) => (p.name + ' ' + p.brand + ' ' + categoryName(p.category)).toLowerCase().includes(q))
  return list
})

const lowStock = computed(() => catalog.products.filter((p) => (Number(p.stock) || 0) <= 5))

function adjust(p, delta) {
  adjustStock(p.id, delta)
  toast.success(`Stok ${p.name} diperbarui (${Math.max(0, Number(p.stock) || 0)}).`)
}

function setDirectStock(p, value) {
  const parsed = Math.max(0, Math.floor(Number(value) || 0))
  updateProduct(p.id, { stock: parsed })
  toast.success(`Stok ${p.name} diset ke ${parsed}.`)
}

/* ---------------- PROMO & VOUCHER ---------------- */
const promoFormOpen = ref(false)
const promoForm = reactive({
  title: '', description: '', code: '', discountType: 'percent', value: 10, minSpend: 0, maxDiscount: null,
  expires: '', type: 'voucher', tag: 'Voucher', memberOnly: false,
})

function resetPromoForm() {
  promoForm.title = ''
  promoForm.description = ''
  promoForm.code = ''
  promoForm.discountType = 'percent'
  promoForm.value = 10
  promoForm.minSpend = 0
  promoForm.maxDiscount = null
  promoForm.expires = ''
  promoForm.type = 'voucher'
  promoForm.tag = 'Voucher'
  promoForm.memberOnly = false
}

function togglePromoForm() {
  promoFormOpen.value = !promoFormOpen.value
  resetPromoForm()
}

function submitPromo() {
  if (!promoForm.title.trim()) { toast.error('Judul promo wajib diisi.'); return }
  addPromo({
    title: promoForm.title.trim(),
    description: promoForm.description || '',
    code: (promoForm.code || '').trim().toUpperCase(),
    discountType: promoForm.discountType,
    value: Number(promoForm.value) || 0,
    minSpend: Number(promoForm.minSpend) || 0,
    maxDiscount: promoForm.maxDiscount === '' || promoForm.maxDiscount === null ? null : Number(promoForm.maxDiscount),
    expires: promoForm.expires || '',
    type: promoForm.type || 'voucher',
    tag: promoForm.tag || 'Promo',
    memberOnly: !!promoForm.memberOnly,
    active: true,
  })
  resetPromoForm()
  promoFormOpen.value = false
  toast.success('Promo ditambahkan.')
}

function handleDeletePromo(promo) {
  if (!confirm(`Hapus promo "${promo.title}"?`)) return
  deletePromo(promo.id)
  toast.success('Promo dihapus.')
}

function discountLabel(promo) {
  if (promo.discountType === 'percent') return promo.value + '%'
  if (promo.discountType === 'fixed') return formatRupiah(promo.value)
  if (promo.discountType === 'shipping') return 'Gratis Ongkir'
  return promo.tag || promo.type || '-'
}

function shippingMethodName(key) {
  return { regular: 'Reguler', express: 'Express', sameday: 'Same Day' }[key] || key
}
</script>

<template>
  <LoginForm v-if="!auth.loggedIn || auth.role !== 'admin'" portal-role="admin" />

  <div v-else class="dash-shell">
    <aside class="dash-sidebar">
      <RouterLink class="brand" to="/">
        <span class="brand-mark">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M13 3 4 14h6l-1 7 9-11h-6z" fill="currentColor" stroke="none" />
          </svg>
        </span>
        <span>Jamal Elektronik<small>Panel Kasir (Admin)</small></span>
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
          <p>Melayani transaksi kasir, tambah/edit produk, konfirmasi pembayaran, stok, serta promo & voucher</p>
        </div>
        <div class="flex flex-wrap" style="gap: 8px">
          <div class="dropdown" :class="{ open: profileOpen }">
            <button type="button" class="dash-user" style="cursor: pointer" @click="profileOpen = !profileOpen">
              <img v-if="auth.avatar" :src="auth.avatar" alt="Foto profil" style="width: 26px; height: 26px; border-radius: 50%; object-fit: cover; display: block; flex: none" />
              <span v-else class="avatar" style="width: 26px; height: 26px; border-radius: 50%; background: var(--primary); color: #fff; display: grid; place-items: center; font-size: 11px; font-weight: 800">{{ initials(auth.name || 'K') }}</span>
              {{ auth.name || 'Kasir' }}
              <span class="badge badge-primary">admin · kasir</span>
            </button>
            <div class="dropdown-menu" style="min-width: 230px">
              <div style="padding: 10px 12px">
                <div class="small muted" style="font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px">Profil Akun</div>
                <b style="color: var(--ink); font-size: 14px; display: block">{{ auth.name || 'Kasir' }}</b>
                <div class="small muted">{{ auth.email || '-' }}</div>
                <div class="small muted">{{ auth.phone || '-' }}</div>
                <div class="small" style="margin-top: 6px"><span class="badge badge-primary">admin · kasir</span></div>
              </div>
              <div class="sep"></div>
              <button type="button" @click="profileOpen = false; profileModalOpen = true">Edit Profil</button>
            </div>
          </div>
          <button class="btn btn-sm" style="color: var(--danger); border-color: var(--border-strong)" @click="handleLogout">Logout</button>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <div class="s-ico" style="background: var(--success-light); color: var(--success)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
          </div>
          <div class="s-val" style="font-size: 18px">{{ formatRupiah(stats.todayPosRevenue) }}</div>
          <div class="s-label">Transaksi Kasir Hari Ini</div>
          <div class="s-trend">{{ stats.todayPosCount }} transaksi POS</div>
        </div>
        <div class="stat-card">
          <div class="s-ico" style="background: var(--accent-light); color: var(--accent-dark)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 9h6M9 13h6" /></svg>
          </div>
          <div class="s-val">{{ stats.waitingPayment }}</div>
          <div class="s-label">Perlu Konfirmasi Bayar</div>
          <div class="s-trend" :style="stats.waitingPayment ? '' : 'color: var(--muted)'">Pesanan non-bank</div>
        </div>
        <div class="stat-card">
          <div class="s-ico" style="background: var(--primary-light); color: var(--primary)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 8l-9-5-9 5 9 5 9-5z" /><path d="M3 8v8l9 5 9-5V8" /><path d="M12 13v8" /></svg>
          </div>
          <div class="s-val">{{ stats.toProcess }}</div>
          <div class="s-label">Pesanan Diproses / Dikemas</div>
          <div class="s-trend" :style="stats.toProcess ? '' : 'color: var(--muted)'">Siap ditangani admin</div>
        </div>
        <div class="stat-card">
          <div class="s-ico" style="background: var(--danger-light); color: var(--danger)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /><path d="M12 9v4M12 17h.01" /></svg>
          </div>
          <div class="s-val">{{ stats.lowStock }}</div>
          <div class="s-label">Stok Menipis</div>
          <div class="s-trend" :style="stats.lowStock ? 'color: var(--danger)' : 'color: var(--muted)'">Sisa ≤ 5 unit</div>
        </div>
      </div>

      <!-- KASIR / POS -->
      <template v-if="tab === 'kasir'">
        <div v-if="lastReceipt" class="panel print-area" style="border-left: 4px solid var(--success)">
          <div class="flex-between flex-wrap mb-2">
            <div>
              <span class="badge badge-success">Transaksi Berhasil</span>
              <h3 style="margin-top: 6px">Struk Kasir · {{ lastReceipt.id }}</h3>
              <div class="small muted">{{ formatDateTime(lastReceipt.createdAt) }} · Kasir: {{ lastReceipt.cashier }} · Pembeli: {{ lastReceipt.customerName }}</div>
            </div>
            <div class="flex no-print" style="gap: 8px">
              <button class="btn btn-sm btn-primary" @click="printLastReceipt">Cetak Struk</button>
              <button class="btn btn-sm" @click="lastReceipt = null">Tutup</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Barang</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
              <tbody>
                <tr v-for="it in lastReceipt.items" :key="it.productId">
                  <td><b style="color: var(--ink)">{{ it.name }}</b></td>
                  <td>{{ it.qty }}</td>
                  <td>{{ formatRupiah(it.price) }}</td>
                  <td><b style="color: var(--ink)">{{ formatRupiah(it.price * it.qty) }}</b></td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="flex-between flex-wrap mt-2" style="font-size: 14px">
            <span>Metode: <b>{{ lastReceipt.paymentMethod }}</b></span>
            <span>Total: <b style="color: var(--primary); font-size: 16px">{{ formatRupiah(lastReceipt.total) }}</b> · Dibayar: <b>{{ formatRupiah(lastReceipt.paid) }}</b> · Kembalian: <b>{{ formatRupiah(lastReceipt.change) }}</b></span>
          </div>
        </div>

        <div v-if="completedOrders.length" class="panel" style="border-left: 4px solid var(--accent)">
          <div class="flex-between flex-wrap" style="gap: 10px">
            <div>
              <span class="badge badge-accent">Nota Otomatis</span>
              <h3 style="margin: 6px 0 2px">Nota dari Pesanan Selesai</h3>
              <div class="small muted">Nota Kasir terisi otomatis dari pesanan pelanggan yang sudah selesai diterima.</div>
            </div>
            <div class="flex flex-wrap" style="gap: 8px; align-items: center">
              <select class="select" style="max-width: 320px" :value="notaOrderId" aria-label="Pilih pesanan selesai" @change="onSelectNotaOrder($event.target.value)">
                <option v-for="o in completedOrders" :key="o.id" :value="o.id">{{ o.id }} · {{ o.customer?.name || 'Pelanggan' }} · {{ formatRupiah(o.totals?.grandTotal || 0) }}</option>
              </select>
              <button type="button" class="btn btn-sm" @click="loadOrderToNota(completedOrders[0])">Muat Nota Terbaru</button>
            </div>
          </div>
        </div>

        <div class="pos-layout">
          <div class="panel">
            <div class="flex-between flex-wrap mb-2" style="gap: 10px">
              <h3 style="margin: 0">Pilih Barang</h3>
              <div class="flex flex-wrap" style="gap: 8px">
                <input v-model="posSearch" class="input" style="max-width: 220px" placeholder="Cari produk / brand..." />
                <select v-model="posCategory" class="select" style="max-width: 170px">
                  <option value="">Semua Kategori</option>
                  <option v-for="c in categories" :key="c.key" :value="c.key">{{ c.name }}</option>
                </select>
              </div>
            </div>

            <div class="pos-grid">
              <div v-for="p in posProducts" :key="p.id" class="pos-product-card">
                <div class="pos-thumb">
                  <ProductArt :category="p.category" :image="productImage(p)" :alt="p.name" />
                </div>
                <div class="pos-product-info">
                  <div class="pos-product-name">{{ p.name }}</div>
                  <div class="small muted">{{ categoryName(p.category) }} · Stok {{ p.stock }}</div>
                  <div class="pos-product-foot">
                    <b>{{ formatRupiah(p.price) }}</b>
                    <button class="btn btn-primary btn-sm" :disabled="(p.stock || 0) <= 0" @click="addPosItem(p)">
                      {{ (p.stock || 0) <= 0 ? 'Habis' : '+ Tambah' }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="panel pos-cart-panel">
            <div class="flex-between mb-2">
              <h3 style="margin: 0">Nota Kasir ({{ posItemCount }})</h3>
              <div class="flex" style="gap: 6px">
                <button v-if="posItems.length" type="button" class="btn btn-sm" @click="printPosNota">Cetak Nota</button>
                <button v-if="posItems.length" class="btn btn-ghost btn-sm" style="color: var(--danger)" @click="clearPos">Reset</button>
              </div>
            </div>

            <div v-if="!posItems.length" class="muted small" style="padding: 24px 0; text-align: center; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border)">
              Belum ada barang dipilih. Klik "+ Tambah" pada daftar produk.
            </div>

            <div v-else class="pos-cart-list">
              <div v-for="item in posItems" :key="item.productId" class="pos-cart-row">
                <div style="min-width: 0; flex: 1">
                  <b style="color: var(--ink); font-size: 13.5px; display: block">{{ item.name }}</b>
                  <span class="small muted">{{ formatRupiah(item.price) }}</span>
                </div>
                <div class="flex" style="gap: 6px">
                  <button class="btn btn-sm" style="padding: 3px 8px" @click="changePosQty(item, -1)">−</button>
                  <b style="min-width: 22px; text-align: center">{{ item.qty }}</b>
                  <button class="btn btn-sm" style="padding: 3px 8px" @click="changePosQty(item, 1)">+</button>
                </div>
              </div>
            </div>

            <div class="mt-2">
              <div class="field">
                <label class="label">Nama Pembeli (Opsional)</label>
                <input v-model="posCustomer.name" class="input" placeholder="Pelanggan Toko" />
              </div>
              <div class="field">
                <label class="label">No. HP / WhatsApp (Opsional)</label>
                <input v-model="posCustomer.phone" class="input" placeholder="08xxxxxxxxxx" />
              </div>
              <div class="field">
                <label class="label">Metode Pembayaran</label>
                <select v-model="posPayment" class="select">
                  <option v-for="pm in posPayments" :key="pm" :value="pm">{{ pm }}</option>
                </select>
              </div>
              <div v-if="posPayment === 'Tunai'" class="field">
                <label class="label">Uang Diterima (Rp)</label>
                <input v-model.number="posCashPaid" type="number" min="0" class="input" placeholder="Masukkan nominal tunai" />
              </div>
              <QrisCodeCard v-if="posPayment === 'QRIS' && posTotal > 0" :amount="posTotal" compact />
            </div>

            <div class="summary-row total">
              <span>Total Bayar</span>
              <b>{{ formatRupiah(posTotal) }}</b>
            </div>
            <div v-if="posPayment === 'Tunai' && posCashPaid > 0" class="summary-row">
              <span>Kembalian</span>
              <b style="color: var(--success)">{{ formatRupiah(posChange) }}</b>
            </div>

            <button class="btn btn-primary btn-block btn-lg mt-2" :disabled="!posItems.length" @click="submitPosTransaction">
              Bayar & Selesaikan Transaksi
            </button>
          </div>
        </div>
      </template>

      <!-- KELOLA PRODUK (TAMBAH / EDIT / HAPUS) -->
      <template v-else-if="tab === 'produk'">
        <div class="panel">
          <div class="flex-between flex-wrap mb-2" style="gap: 10px">
            <div class="flex flex-wrap" style="gap: 8px">
              <input v-model="productSearch" class="input" style="max-width: 230px" placeholder="Cari produk..." />
              <select v-model="productCategory" class="select" style="max-width: 200px">
                <option value="">Semua Kategori</option>
                <option v-for="c in categories" :key="c.key" :value="c.key">{{ c.name }}</option>
              </select>
            </div>
            <button class="btn btn-primary" @click="startAddProduct">+ Tambah Produk</button>
          </div>

          <div v-if="productFormOpen" class="card card-pad mb-2 animate-in" style="background: var(--surface-2)">
            <h3>{{ editingId ? 'Edit Produk' : 'Tambah Produk Baru' }}</h3>
            <div class="grid grid-2 mt-1" style="gap: 12px">
              <div class="field"><label class="label">Nama Produk *</label><input v-model="productForm.name" class="input" placeholder="Nama produk" /></div>
              <div class="field"><label class="label">Brand</label><input v-model="productForm.brand" class="input" placeholder="Brand" /></div>
              <div class="field">
                <label class="label">Kategori</label>
                <select v-model="productForm.category" class="select">
                  <option v-for="c in categories" :key="c.key" :value="c.key">{{ c.name }}</option>
                </select>
              </div>
              <div class="field"><label class="label">Badge</label><input v-model="productForm.badge" class="input" placeholder="Diskon / Baru / Promo" /></div>
              <div class="field" style="grid-column: 1 / -1">
                <label class="label" for="product-image-url">Gambar Produk</label>
                <div
                  class="image-dropzone"
                  :class="{ 'drag-over': imageDragOver }"
                  @dragover="onImageDragOver"
                  @dragenter="onImageDragOver"
                  @dragleave="onImageDragLeave"
                  @drop="onImageDrop"
                >
                  <div class="image-dropzone-main">
                    <img v-if="productForm.image" :src="productForm.image" alt="Preview gambar produk" class="image-dropzone-preview" />
                    <div v-else class="image-dropzone-placeholder">
                      <span>Seret & lepas gambar dari browser/internet</span>
                      <small>atau tempel gambar dengan Ctrl+V</small>
                    </div>
                    <div class="image-dropzone-actions">
                      <input id="product-image-url" v-model="productForm.image" class="input" placeholder="URL gambar dari internet, kosongkan pakai gambar bawaan" />
                      <div class="flex flex-wrap" style="gap: 8px">
                        <label class="btn btn-sm">
                          Upload Gambar
                          <input type="file" accept="image/*" style="display: none" @change="handleImageUpload" />
                        </label>
                        <button type="button" class="btn btn-sm" @click="pasteImageFromClipboard">Tempel Gambar</button>
                        <a v-if="productForm.image" class="btn btn-sm" :href="productForm.image" target="_blank" rel="noopener">Buka Gambar</a>
                        <button v-if="productForm.image" type="button" class="btn btn-sm" @click="productForm.image = ''">Reset Gambar</button>
                      </div>
                    </div>
                  </div>
                </div>
                <div class="hint">PNG, JPG, WebP, atau GIF. Bisa seret & lepas, tempel (Ctrl+V), upload, atau isi URL internet.</div>
              </div>
              <div class="field" style="grid-column: 1 / -1">
                <label class="label">Varian Warna <span class="muted" style="font-weight: 500">(atur semua warna, stok, harga &amp; kode warna)</span></label>
                <div class="variant-editor">
                  <div v-if="productForm.colors.length" class="variant-row variant-row-color small muted" aria-hidden="true">
                    <span>Nama Warna</span>
                    <span>Kode Warna</span>
                    <span>Stok</span>
                    <span>Harga (Rp)</span>
                    <span></span>
                  </div>
                  <div v-for="(row, i) in productForm.colors" :key="'color-' + i" class="variant-row variant-row-color">
                    <input v-model="row.name" class="input" :placeholder="'Warna ' + (i + 1) + ', contoh: Black'" aria-label="Nama warna" />
                    <input v-model="row.swatch" class="input" placeholder="mis. #111827" aria-label="Kode warna" />
                    <input v-model.number="row.stock" type="number" min="0" class="input" placeholder="Opsional" aria-label="Stok warna" />
                    <input v-model.number="row.price" type="number" min="0" class="input" placeholder="Opsional" aria-label="Harga warna" />
                    <button type="button" class="btn btn-sm btn-danger" @click="removeColorRow(i)">Hapus</button>
                  </div>
                  <div v-if="!productForm.colors.length" class="small muted">Belum ada warna.</div>
                  <div>
                    <button type="button" class="btn btn-sm" @click="addColorRow">+ Tambah Warna</button>
                  </div>
                </div>
                <div class="hint">Stok, harga, dan kode warna opsional. Kosongkan stok/harga bila ingin memakai stok &amp; harga utama produk.</div>
              </div>
              <div class="field" style="grid-column: 1 / -1">
                <label class="label">Varian Produk <span class="muted" style="font-weight: 500">(atur semua varian, stok &amp; harga)</span></label>
                <div class="variant-editor">
                  <div v-if="productForm.variants.length" class="variant-row variant-row-variant small muted" aria-hidden="true">
                    <span>Nama Varian</span>
                    <span>Stok</span>
                    <span>Harga (Rp)</span>
                    <span></span>
                  </div>
                  <div v-for="(row, i) in productForm.variants" :key="'variant-' + i" class="variant-row variant-row-variant">
                    <input v-model="row.name" class="input" :placeholder="'Varian ' + (i + 1) + ', contoh: 128 GB / Standar'" aria-label="Nama varian" />
                    <input v-model.number="row.stock" type="number" min="0" class="input" placeholder="Opsional" aria-label="Stok varian" />
                    <input v-model.number="row.price" type="number" min="0" class="input" placeholder="Opsional" aria-label="Harga varian" />
                    <button type="button" class="btn btn-sm btn-danger" @click="removeVariantRow(i)">Hapus</button>
                  </div>
                  <div v-if="!productForm.variants.length" class="small muted">Belum ada varian.</div>
                  <div>
                    <button type="button" class="btn btn-sm" @click="addVariantRow">+ Tambah Varian</button>
                  </div>
                </div>
                <div class="hint">Contoh varian: kapasitas, ukuran, tipe, atau edisi produk. Stok &amp; harga opsional.</div>
              </div>
              <div class="field"><label class="label">Harga Jual (Rp) *</label><input v-model.number="productForm.price" type="number" min="0" class="input" /></div>
              <div class="field"><label class="label">Harga Asli / Coret (Rp)</label><input v-model.number="productForm.originalPrice" type="number" min="0" class="input" placeholder="Opsional" /></div>
              <div class="field"><label class="label">Stok</label><input v-model.number="productForm.stock" type="number" min="0" class="input" /></div>
              <div class="field"><label class="label">Tagline</label><input v-model="productForm.tagline" class="input" placeholder="Kalimat singkat" /></div>
              <div class="field" style="grid-column: 1 / -1"><label class="label">Deskripsi</label><textarea v-model="productForm.description" class="textarea" rows="3"></textarea></div>
              <div style="grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 16px">
                <label class="checkbox"><input v-model="productForm.isNew" type="checkbox" /> Produk Baru</label>
                <label class="checkbox"><input v-model="productForm.featured" type="checkbox" /> Unggulan</label>
                <label class="checkbox"><input v-model="productForm.flashSale" type="checkbox" /> Flash Sale</label>
              </div>
            </div>
            <div class="flex" style="gap: 8px; margin-top: 8px">
              <button class="btn btn-primary" @click="saveProduct">{{ editingId ? 'Simpan Perubahan' : 'Simpan Produk' }}</button>
              <button class="btn" @click="cancelProductForm">Batal</button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Produk</th><th>Kategori</th><th>Harga</th><th>Diskon</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                <tr v-for="p in filteredProducts" :key="p.id">
                  <td>
                    <div class="flex" style="gap: 10px; align-items: center; min-width: 220px">
                      <a :href="productImage(p)" target="_blank" rel="noopener" style="width: 48px; height: 48px; border-radius: 10px; overflow: hidden; border: 1px solid var(--border); background: var(--surface-2); display: grid; place-items: center; flex: none; padding: 4px">
                        <ProductArt :category="p.category" :image="productImage(p)" :alt="p.name" size="44" />
                      </a>
                      <span style="min-width: 0">
                        <b style="color: var(--ink)">{{ p.name }}</b>
                        <div class="small muted">{{ p.brand }} · {{ p.id }}</div>
                        <div v-if="productColorNames(p).length || productVariantNames(p).length" class="small muted" style="margin-top: 2px">
                          <span v-if="productColorNames(p).length">Warna: {{ colorSummary(p) }}</span>
                          <span v-if="productColorNames(p).length && productVariantNames(p).length"> · </span>
                          <span v-if="productVariantNames(p).length">Varian: {{ variantSummary(p) }}</span>
                        </div>
                      </span>
                    </div>
                  </td>
                  <td>{{ categoryName(p.category) }}</td>
                  <td><b style="color: var(--ink)">{{ formatRupiah(p.price) }}</b><div v-if="p.originalPrice && p.originalPrice > p.price" class="small muted" style="text-decoration: line-through">{{ formatRupiah(p.originalPrice) }}</div></td>
                  <td><span v-if="p.originalPrice && p.originalPrice > p.price" class="badge badge-danger">-{{ Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) }}%</span><span v-else class="muted">-</span></td>
                  <td>
                    <div class="flex" style="gap: 5px">
                      <button class="btn btn-sm" style="padding: 4px 9px" @click="adjust(p, -1)">−</button>
                      <b style="min-width: 30px; text-align: center; color: var(--ink)">{{ p.stock }}</b>
                      <button class="btn btn-sm" style="padding: 4px 9px" @click="adjust(p, 1)">+</button>
                    </div>
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-sm">
                      <span v-if="p.isNew" class="badge badge-primary">Baru</span>
                      <span v-if="p.featured" class="badge badge-accent">Unggulan</span>
                      <span v-if="p.flashSale" class="badge badge-danger">Flash</span>
                      <span v-if="(p.stock || 0) <= 0" class="badge badge-danger">Habis</span>
                      <span v-if="!p.isNew && !p.featured && !p.flashSale && (p.stock || 0) > 0" class="muted">-</span>
                    </div>
                  </td>
                  <td>
                    <div class="flex" style="gap: 5px">
                      <button class="btn btn-sm" @click="startEditProduct(p)">Edit</button>
                      <button class="btn btn-sm btn-danger" @click="handleDeleteProduct(p)">Hapus</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="small muted mt-1">{{ filteredProducts.length }} produk</p>
        </div>
      </template>

      <!-- STOK BARANG -->
      <template v-else-if="tab === 'stok'">
        <div class="panel">
          <div class="flex-between flex-wrap mb-2" style="gap: 10px">
            <div class="flex flex-wrap" style="gap: 8px">
              <input v-model="inventorySearch" class="input" style="max-width: 260px" placeholder="Cari produk / brand..." />
              <select v-model="inventoryCategory" class="select" style="max-width: 190px">
                <option value="">Semua Kategori</option>
                <option v-for="c in categories" :key="c.key" :value="c.key">{{ c.name }}</option>
              </select>
            </div>
            <span class="small muted">{{ filteredInventory.length }} produk · {{ lowStock.length }} stok menipis</span>
          </div>
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Produk</th><th>Kategori</th><th>Harga</th><th>Stok</th><th>Status</th><th>Aksi Cepat</th></tr></thead>
              <tbody>
                <tr v-for="p in filteredInventory" :key="p.id">
                  <td><b style="color: var(--ink)">{{ p.name }}</b><div class="small muted">{{ p.brand }}</div></td>
                  <td>{{ categoryName(p.category) }}</td>
                  <td><b style="color: var(--ink)">{{ formatRupiah(p.price) }}</b></td>
                  <td>
                    <div class="flex" style="gap: 5px">
                      <button class="btn btn-sm" style="padding:4px 9px" @click="adjust(p, -1)">−</button>
                      <input
                        type="number"
                        min="0"
                        class="input"
                        style="width: 68px; padding: 4px 8px; text-align: center; font-weight: 700"
                        :value="p.stock"
                        @change="setDirectStock(p, $event.target.value)"
                      />
                      <button class="btn btn-sm" style="padding:4px 9px" @click="adjust(p, 1)">+</button>
                    </div>
                  </td>
                  <td><span class="badge" :class="(p.stock || 0) <= 0 ? 'badge-danger' : (p.stock || 0) <= 5 ? 'badge-warning' : 'badge-success'">{{ (p.stock || 0) <= 0 ? 'Habis' : (p.stock || 0) <= 5 ? 'Menipis' : 'Aman' }}</span></td>
                  <td><button class="btn btn-sm" @click="adjust(p, 10)">+10</button></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </template>

      <!-- PROMO & VOUCHER -->
      <template v-else-if="tab === 'promo'">
        <div class="panel">
          <div class="flex-between flex-wrap mb-2" style="gap: 10px">
            <h3 style="margin: 0">Promo & Voucher ({{ catalog.promos.length }})</h3>
            <button class="btn btn-primary" @click="togglePromoForm">+ Tambah Promo</button>
          </div>

          <div v-if="promoFormOpen" class="card card-pad mb-2 animate-in" style="background: var(--surface-2)">
            <h3>Tambah Promo Baru</h3>
            <div class="grid grid-2 mt-1" style="gap: 12px">
              <div class="field"><label class="label">Judul Promo *</label><input v-model="promoForm.title" class="input" placeholder="Contoh: Hemat 10%" /></div>
              <div class="field"><label class="label">Kode Voucher</label><input v-model="promoForm.code" class="input" placeholder="HEMAT10" style="text-transform: uppercase" /></div>
              <div class="field" style="grid-column: 1 / -1"><label class="label">Deskripsi</label><textarea v-model="promoForm.description" class="textarea" rows="2"></textarea></div>
              <div class="field"><label class="label">Tipe Promo</label>
                <select v-model="promoForm.type" class="select"><option value="voucher">Voucher</option><option value="flashsale">Flash Sale</option><option value="discount">Diskon</option><option value="shipping">Gratis Ongkir</option><option value="bundle">Bundle</option><option value="cashback">Cashback</option><option value="member">Member</option></select>
              </div>
              <div class="field"><label class="label">Tag</label><input v-model="promoForm.tag" class="input" placeholder="Voucher / Diskon / ..." /></div>
              <div class="field"><label class="label">Jenis Diskon</label>
                <select v-model="promoForm.discountType" class="select"><option value="percent">Persen (%)</option><option value="fixed">Potongan (Rp)</option><option value="shipping">Gratis Ongkir</option></select>
              </div>
              <div class="field"><label class="label">Nilai {{ promoForm.discountType === 'percent' ? '(%)' : promoForm.discountType === 'fixed' ? '(Rp)' : '' }}</label><input v-model.number="promoForm.value" type="number" min="0" class="input" /></div>
              <div class="field"><label class="label">Min. Belanja (Rp)</label><input v-model.number="promoForm.minSpend" type="number" min="0" class="input" /></div>
              <div class="field"><label class="label">Maks. Diskon (Rp, opsional)</label><input v-model.number="promoForm.maxDiscount" type="number" min="0" class="input" /></div>
              <div class="field"><label class="label">Kedaluwarsa</label><input v-model="promoForm.expires" type="date" class="input" /></div>
              <div style="grid-column: 1 / -1"><label class="checkbox"><input v-model="promoForm.memberOnly" type="checkbox" /> Khusus member</label></div>
            </div>
            <div class="flex" style="gap: 8px; margin-top: 8px">
              <button class="btn btn-primary" @click="submitPromo">Simpan Promo</button>
              <button class="btn" @click="promoFormOpen = false">Batal</button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Promo</th><th>Kode</th><th>Diskon</th><th>Min. Belanja</th><th>Berakhir</th><th>Aktif</th><th>Aksi</th></tr></thead>
              <tbody>
                <tr v-for="p in catalog.promos" :key="p.id">
                  <td><b style="color: var(--ink)">{{ p.title }}</b><div class="small muted" style="max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ p.description }}</div></td>
                  <td><span v-if="p.code" class="code" style="font-weight: 800; color: var(--primary); letter-spacing: .05em">{{ p.code }}</span><span v-else class="muted">-</span></td>
                  <td><span class="badge badge-accent">{{ discountLabel(p) }}</span></td>
                  <td class="small">{{ p.minSpend ? formatRupiah(p.minSpend) : '-' }}</td>
                  <td class="small muted">{{ p.expires || '-' }}</td>
                  <td><label class="checkbox"><input v-model="p.active" type="checkbox" /> {{ p.active !== false ? 'Ya' : 'Tidak' }}</label></td>
                  <td><button class="btn btn-sm btn-danger" @click="handleDeletePromo(p)">Hapus</button></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p class="small muted mt-1">{{ catalog.promos.length }} promo · centang "Aktif" untuk menampilkan/menyembunyikan promo di halaman toko</p>
        </div>
      </template>

      <!-- PESANAN & RIWAYAT -->
      <template v-else>
        <div class="panel">
          <div class="flex-between flex-wrap mb-2" style="gap: 10px">
            <div class="flex flex-wrap" style="gap: 8px">
              <input v-model="search" class="input" style="max-width: 240px" placeholder="Cari no. pesanan / pelanggan..." />
              <select v-model="statusFilter" class="select" style="max-width: 200px">
                <option value="">Semua Status</option>
                <option v-for="s in ORDER_STATUSES" :key="s.key" :value="s.key">{{ s.key }}</option>
              </select>
            </div>
            <span class="small muted">{{ tabOrders.length }} transaksi</span>
          </div>

          <div v-if="!tabOrders.length" class="empty-state">
            <h3>Tidak ada transaksi</h3>
            <p class="small">Antrian kosong untuk tampilan ini.</p>
          </div>

          <div v-for="order in tabOrders" :key="order.id" class="card card-pad print-area" style="margin-bottom: 14px; border-left: 4px solid var(--primary)">
            <div class="flex-between flex-wrap" style="gap: 10px; margin-bottom: 10px">
              <div>
                <b style="color: var(--ink); font-size: 15px">{{ order.id }}</b>
                <div class="small muted">{{ formatDateTime(order.createdAt) }} · {{ shippingMethodName(order.shippingMethod) }} · {{ order.paymentMethod }}</div>
              </div>
              <div class="flex flex-wrap" style="gap: 8px; align-items: center">
                <span class="order-status" :class="statusClass(order.status)">{{ order.status }}</span>
                <b style="color: var(--ink)">{{ formatRupiah(order.totals?.grandTotal || 0) }}</b>
              </div>
            </div>

            <div class="grid grid-2" style="gap: 14px; margin-bottom: 12px">
              <div>
                <div class="small label">Pelanggan</div>
                <p class="small" style="margin: 4px 0"><b style="color: var(--ink)">{{ order.customer?.name }}</b><br />{{ order.customer?.phone }}<br />{{ order.customer?.address }}, {{ order.customer?.city }} {{ order.customer?.postalCode }}</p>
                <p v-if="order.customer?.note" class="small muted">Catatan: {{ order.customer.note }}</p>
              </div>
              <div>
                <div class="small label">Daftar Barang</div>
                <div v-for="item in order.items" :key="(item.variantKey || '') + item.productId + item.name" class="admin-order-item">
                  <div class="admin-order-thumb">
                    <ProductArt :category="item.category || 'smartphone'" :image="productImage(item)" :alt="item.name" />
                  </div>
                  <div class="small" style="min-width: 0">
                    <b style="color: var(--ink); font-weight: 600">{{ item.name }}</b><span v-if="item.variantLabel || item.color"> · {{ item.variantLabel || ('Warna: ' + item.color) }}</span><span class="muted"> × {{ item.qty }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="order.shippingInfo?.trackingNumber" class="small mb-2" style="background: var(--surface-2); border-radius: 8px; padding: 8px 10px">
              Kurir: <b>{{ order.shippingInfo.courier }}</b> · No. Resi: <b>{{ order.shippingInfo.trackingNumber }}</b>
            </div>

            <div v-if="order.status === 'Menunggu Pembayaran' && isBankPaymentMethod(order.paymentMethod)" class="small no-print" style="margin-bottom: 10px; padding: 8px 10px; border-radius: 8px; background: var(--primary-soft); color: var(--primary-dark); font-weight: 600">
              Pembayaran via {{ order.paymentMethod }} otomatis. Setelah pelanggan membayar, pesanan langsung berstatus <b>Dikemas</b> tanpa perlu dikonfirmasi admin.
            </div>

            <div class="flex flex-wrap no-print" style="gap: 8px">
              <button v-if="order.status === 'Menunggu Pembayaran' && !isBankPaymentMethod(order.paymentMethod)" class="btn btn-sm btn-success" @click="markPaid(order)">Konfirmasi Bayar</button>
              <button v-if="order.status === 'Dibayar' || (order.status === 'Menunggu Pembayaran' && !isBankPaymentMethod(order.paymentMethod))" class="btn btn-sm btn-primary" @click="startProcess(order)">Proses Pesanan</button>
              <button v-if="order.status === 'Diproses'" class="btn btn-sm btn-primary" @click="markPacked(order)">Sudah Dikemas</button>
              <button class="btn btn-sm" @click="printOrderNota(order)">Cetak Struk / Nota</button>
              <button v-if="order.status === 'Dikirim'" class="btn btn-sm btn-success" @click="complete(order)">Pesanan Selesai</button>
              <button v-if="!['Selesai', 'Dibatalkan', 'Dikirim'].includes(order.status)" class="btn btn-sm" style="color: var(--danger)" @click="handleCancel(order)">Batalkan</button>
            </div>

            <div v-if="order.status === 'Dikemas'" class="card card-pad mt-2 no-print" style="background: var(--surface-2); border-style: dashed">
              <div class="small label">Kirim Pesanan</div>
              <div class="grid grid-2 mt-1" style="gap: 10px">
                <div class="field" style="margin: 0">
                  <label class="label">Kurir</label>
                  <select v-model="getDraft(order.id).courier" class="select">
                    <option v-for="c in couriers" :key="c" :value="c">{{ c }}</option>
                  </select>
                </div>
                <div class="field" style="margin: 0">
                  <label class="label">Nomor Resi *</label>
                  <input v-model="getDraft(order.id).trackingNumber" class="input" placeholder="Nomor resi pengiriman" @keyup.enter="ship(order)" />
                </div>
              </div>
              <button class="btn btn-primary btn-sm mt-1" @click="ship(order)">Kirim & Update Status</button>
            </div>
          </div>
        </div>
      </template>
    </main>
  </div>

  <ProfileModal v-model:open="profileModalOpen" />
</template>

<style scoped>
.pos-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) 360px;
  gap: 20px;
  align-items: start;
}

.pos-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  max-height: 540px;
  overflow-y: auto;
  padding-right: 4px;
}

.pos-product-card {
  display: flex;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-2);
  align-items: center;
}

.pos-thumb {
  width: 56px;
  height: 56px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  padding: 4px;
  flex: none;
  overflow: hidden;
}

.pos-thumb :deep(img),
.pos-thumb :deep(svg) {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}

.pos-product-info {
  flex: 1;
  min-width: 0;
}

.pos-product-name {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pos-product-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
}

.pos-product-foot b {
  font-size: 13.5px;
  color: var(--primary);
}

.pos-cart-panel {
  position: sticky;
  top: 20px;
}

.pos-cart-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  padding: 12px 0;
  max-height: 240px;
  overflow-y: auto;
}

.pos-cart-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.admin-order-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
}

.admin-order-item + .admin-order-item {
  border-top: 1px solid var(--border);
}

.admin-order-thumb {
  width: 42px;
  height: 42px;
  border-radius: 9px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  display: grid;
  place-items: center;
  padding: 4px;
  flex: none;
  overflow: hidden;
}

.variant-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--surface-2);
}

.variant-editor .input {
  flex: 1;
  min-width: 0;
  width: 100%;
  background: var(--surface);
}

.variant-row {
  display: grid;
  gap: 6px;
  align-items: center;
}

.variant-row-color {
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) 90px 120px auto;
}

.variant-row-variant {
  grid-template-columns: minmax(0, 1.6fr) 90px 130px auto;
}

@media (max-width: 720px) {
  .variant-row-color,
  .variant-row-variant {
    grid-template-columns: 1fr 1fr;
  }
  .variant-row > span:nth-child(n) {
    display: none;
  }
  .variant-row .btn {
    grid-column: 1 / -1;
  }
}

@media (max-width: 1040px) {
  .pos-layout {
    grid-template-columns: 1fr;
  }
  .pos-cart-panel {
    position: static;
  }
}

@media (max-width: 640px) {
  .pos-grid {
    grid-template-columns: 1fr;
  }
}
</style>
