import { knownBrandProducts } from './knownBrandProducts.js'

export const categories = [
  { key: 'smartphone', name: 'Smartphone', description: 'Ponsel flagship & menengah' },
  { key: 'laptop', name: 'Laptop', description: 'Notebook kerja, kuliah & gaming' },
  { key: 'tablet', name: 'Tablet', description: 'Tablet serbaguna & produktivitas' },
  { key: 'headphones', name: 'Headphone', description: 'Headset over-ear & in-ear' },
  { key: 'earbuds', name: 'Earbuds', description: 'TWS & earbuds nirkabel' },
  { key: 'smartwatch', name: 'Smartwatch', description: 'Jam pintar & fitness tracker' },
  { key: 'tv', name: 'Televisi', description: 'Smart TV, OLED & 4K' },
  { key: 'camera', name: 'Kamera', description: 'Kamera mirrorless, DSLR & action cam' },
  { key: 'speaker', name: 'Speaker', description: 'Speaker portabel & soundbar' },
  { key: 'console', name: 'Gaming', description: 'Console & aksesoris gaming' },
  { key: 'monitor', name: 'Monitor', description: 'Monitor kerja & gaming' },
  { key: 'keyboard', name: 'Keyboard', description: 'Keyboard mechanical & wireless' },
  { key: 'mouse', name: 'Mouse', description: 'Mouse presisi & ergonomis' },
  { key: 'smart-home', name: 'Smart Home', description: 'Asisten suara, CCTV & otomasi' },
  { key: 'charger', name: 'Power & Charger', description: 'Power bank & charger cepat' },
  { key: 'router', name: 'Router & Network', description: 'Router WiFi & perangkat jaringan' },
  { key: 'projector', name: 'Proyektor', description: 'Proyektor mini & home theater' },
  { key: 'printer', name: 'Printer', description: 'Printer semua fungsi & tinta' },
  { key: 'drone', name: 'Drone', description: 'Drone kamera & petualangan' },
  { key: 'vr', name: 'VR Headset', description: 'Headset realitas virtual' },
]

export const brands = [
  'Apple', 'Samsung', 'Sony', 'LG', 'Canon', 'Nikon', 'Google', 'Microsoft', 'Dell', 'HP', 'Lenovo', 'ASUS',
  'Xiaomi', 'OnePlus', 'Oppo', 'Vivo', 'Bose', 'Sennheiser', 'JBL', 'Logitech', 'Razer', 'Keychron',
  'Anker', 'Belkin', 'TP-Link', 'Netgear', 'DJI', 'GoPro', 'Fujifilm', 'Epson', 'Brother', 'BenQ', 'Garmin',
  'Amazon', 'Ring', 'Meta', 'Nintendo',
]

export const products = knownBrandProducts

export function findProduct(id) {
  return products.find((p) => p.id === id) || null
}

export const reviewPool = [
  { name: 'Rizky Pratama', rating: 5, text: 'Barang sampai cepat, packing rapi. Kualitas sesuai deskripsi, recommended!' },
  { name: 'Dewi Lestari', rating: 5, text: 'Produk ori, fungsi lengkap. Pelayanan CS cepat membalas. Suka banget.' },
  { name: 'Andi Wijaya', rating: 4, text: 'Kualitas bagus, harga pas. Sayang pengiriman agak lama, tapi overall puas.' },
  { name: 'Siti Nurhaliza', rating: 5, text: 'Sudah pakai beberapa hari, performa stabil. Worth it!' },
  { name: 'Budi Santoso', rating: 4, text: 'Sesuai ekspektasi, kondisi baru. Akan beli lagi kalau ada promo.' },
  { name: 'Mega Putri', rating: 5, text: 'Cocok untuk kerja sehari-hari. Kemasan aman, tidak ada yang rusak.' },
  { name: 'Fajar Hidayat', rating: 4, text: 'Fitur lengkap, mudah dipakai. Dokumentasi agak singkat.' },
  { name: 'Lina Marlina', rating: 5, text: 'Lebih bagus dari harga sekitar ini. Penjual responsif. Terima kasih.' },
]

export function reviewsFor(productId, count = 4) {
  const seed = String(productId).split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const picked = []
  for (let i = 0; i < count; i++) {
    const base = reviewPool[(seed + i * 3) % reviewPool.length]
    picked.push({
      id: productId + '-r' + i,
      name: base.name,
      rating: base.rating,
      text: base.text,
      date: new Date(Date.now() - (i + 1) * 86400000 * (3 + (seed % 5))).toISOString(),
      verified: true,
    })
  }
  return picked
}

export const testimonials = [
  { name: 'Rina Kusuma', role: 'Mahasiswa IT', text: 'Belanja laptop kuliah di Jamal Elektronik Store gampang, produk lengkap, harga ada promo, dan pengiriman cepat.', rating: 5 },
  { name: 'Hendra Saputra', role: 'Content Creator', text: 'Kamera dan audio untuk konten saya beli di sini. Spesifikasi jelas, harga transparan, pelayanan memuaskan.', rating: 5 },
  { name: 'Salsabila Putri', role: 'Ibu Rumah Tangga', text: 'Beli TV, speaker, dan perlengkapan smart home. Tampilan websitenya mudah dipakai, pilihan produknya banyak.', rating: 4 },
  { name: 'Dani Firmansyah', role: 'Gamer', text: 'Console, monitor, keyboard, mouse lengkap. Ada flash sale hampir tiap minggu. Recommended buat gamer.', rating: 5 },
  { name: 'Ayu Lestari', role: 'Pengusaha', text: 'Stok router, printer, dan charger kantor tinggal checkout. Invoice rapi, proses cepat.', rating: 4 },
  { name: 'Joko Susilo', role: 'Pelajar', text: 'Earbuds dan power bank murah tapi awet. Diskon member bikin hemat. Suka!', rating: 5 },
]

export const faqs = [
  { q: 'Bagaimana cara memesan produk?', a: 'Pilih produk, klik "Tambah ke Keranjang" atau "Beli Sekarang", lanjut ke checkout, isi data pengiriman & pembayaran, lalu konfirmasi pesanan. Kamu akan menerima nomor pesanan.' },
  { q: 'Apa saja metode pembayaran yang tersedia?', a: 'Transfer bank, virtual account, e-wallet (DANA, OVO, GoPay, ShopeePay), kartu kredit/debit, QRIS, Cicilan 0%, dan COD (bayar di tempat) untuk area tertentu.' },
  { q: 'Apakah produk dijamin original & bergaransi?', a: 'Ya. Semua produk original dengan garansi resmi dari distributor atau toko. Kami menyediakan garansi toko tambahan untuk produk tertentu.' },
  { q: 'Berapa lama pengiriman?', a: 'Reguler 2-5 hari kerja, Express 1-2 hari kerja, Same Day untuk kota terpilih. Gratis ongkir untuk belanja minimal Rp250.000.' },
  { q: 'Ada promo & diskon apa saja?', a: 'Flash sale harian, diskon produk, voucher potongan harga, gratis ongkir, cashback, bundling, dan diskon khusus member. Cek halaman Promo untuk kode voucher terbaru.' },
  { q: 'Bagaimana cara mengajukan retur / klaim garansi?', a: 'Hubungi CS kami dengan nomor pesanan dan foto produk. Ketentuan retur mengikuti kondisi produk (7 hari untuk kerusakan), dan klaim garansi sesuai ketentuan vendor.' },
  { q: 'Apa perbedaan login User, Admin, dan Operator?', a: 'User untuk berbelanja & riwayat pesanan, Admin untuk mengelola produk, pesanan, pengguna, promo & laporan, Operator untuk memproses pesanan, packing, pengiriman & stok.' },
]

export const paymentMethods = ['Transfer Bank', 'Virtual Account', 'E-Wallet', 'QRIS', 'Kartu Kredit', 'Cicilan 0%', 'COD']

export const shippingMethods = [
  { key: 'regular', name: 'Reguler', desc: '2-5 hari kerja', cost: 15000 },
  { key: 'express', name: 'Express', desc: '1-2 hari kerja', cost: 30000 },
  { key: 'sameday', name: 'Same Day', desc: 'Hari ini (area kota terpilih)', cost: 50000 },
]

export const couriers = ['JNE', 'SiCepat', 'J&T Express', 'AnterAja', 'Ninja Xpress', 'Pos Indonesia']
