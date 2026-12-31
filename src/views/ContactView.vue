<script setup>
import { reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import Breadcrumb from '../components/Breadcrumb.vue'
import { toast } from '../store/toasts'
import { STORE_NAME, STORE_EMAIL, STORE_PHONE, STORE_ADDRESS } from '../utils/format'

const form = reactive({ name: '', email: '', phone: '', subject: 'Pertanyaan Produk', message: '' })
const errors = ref({})
const sending = ref(false)

const subjects = ['Pertanyaan Produk', 'Bantuan Pembayaran', 'Status Pengiriman', 'Retur & Garansi', 'Kerja Sama', 'Lainnya']

const contactInfo = [
  { title: 'Telepon', value: STORE_PHONE, desc: 'Senin - Sabtu, 09.00 - 21.00 WIB' },
  { title: 'Email', value: STORE_EMAIL, desc: 'Balasan 1x24 jam kerja' },
  { title: 'WhatsApp', value: STORE_PHONE, desc: 'Konsultasi produk cepat' },
  { title: 'Alamat', value: STORE_ADDRESS, desc: 'Kunjungan dengan janji temu' },
]

function validate() {
  const e = {}
  if (!form.name.trim()) e.name = 'Nama wajib diisi.'
  if (!form.email.trim()) e.email = 'Email wajib diisi.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Format email tidak valid.'
  if (!form.message.trim()) e.message = 'Pesan wajib diisi.'
  errors.value = e
  return Object.keys(e).length === 0
}

function submit() {
  if (!validate()) return
  sending.value = true
  setTimeout(() => {
    sending.value = false
    toast.success('Pesan terkirim! CS kami akan segera menghubungi kamu.')
    form.name = ''
    form.email = ''
    form.phone = ''
    form.message = ''
    form.subject = 'Pertanyaan Produk'
  }, 500)
}
</script>

<template>
  <div class="section">
    <div class="container">
      <Breadcrumb :items="[{ label: 'Kontak' }]" />

      <div class="section-head">
        <div>
          <span class="kicker">Kontak</span>
          <h1 style="margin: 0">Hubungi {{ STORE_NAME }}</h1>
          <p class="muted" style="margin-top: 4px">Ada pertanyaan produk, bantuan pesanan, atau kerja sama? Kami siap membantu.</p>
        </div>
      </div>

      <div class="grid grid-4 mb-2">
        <div v-for="c in contactInfo" :key="c.title" v-reveal class="card card-pad">
          <h3 style="font-size: 14.5px">{{ c.title }}</h3>
          <p style="margin: 6px 0 4px; font-size: 13.5px; color: var(--ink); word-break: break-word">{{ c.value }}</p>
          <p class="small muted" style="margin: 0">{{ c.desc }}</p>
        </div>
      </div>

      <div class="checkout-grid">
        <div class="panel">
          <h3>Kirim Pesan</h3>
          <form class="mt-1" @submit.prevent="submit" novalidate>
            <div class="grid grid-2" style="gap: 12px">
              <div class="field">
                <label class="label" for="k-name">Nama <span class="req">*</span></label>
                <input id="k-name" v-model="form.name" class="input" :class="{ invalid: errors.name }" placeholder="Nama kamu" />
                <div v-if="errors.name" class="error">{{ errors.name }}</div>
              </div>
              <div class="field">
                <label class="label" for="k-email">Email <span class="req">*</span></label>
                <input id="k-email" v-model="form.email" type="email" class="input" :class="{ invalid: errors.email }" placeholder="nama@email.com" />
                <div v-if="errors.email" class="error">{{ errors.email }}</div>
              </div>
              <div class="field">
                <label class="label" for="k-phone">Telepon / WhatsApp</label>
                <input id="k-phone" v-model="form.phone" class="input" placeholder="08xxxxxxxxxx" />
              </div>
              <div class="field">
                <label class="label" for="k-subject">Topik</label>
                <select id="k-subject" v-model="form.subject" class="select">
                  <option v-for="s in subjects" :key="s" :value="s">{{ s }}</option>
                </select>
              </div>
              <div class="field" style="grid-column: 1 / -1">
                <label class="label" for="k-message">Pesan <span class="req">*</span></label>
                <textarea id="k-message" v-model="form.message" class="textarea" rows="5" :class="{ invalid: errors.message }" placeholder="Ceritakan kebutuhanmu..."></textarea>
                <div v-if="errors.message" class="error">{{ errors.message }}</div>
              </div>
            </div>
            <button type="submit" class="btn btn-primary" :disabled="sending">{{ sending ? 'Mengirim...' : 'Kirim Pesan' }}</button>
          </form>
        </div>

        <div>
          <div class="card card-pad" style="margin-bottom: 24px">
            <h3>Lokasi Toko</h3>
            <div class="skeleton" style="height: 180px; border-radius: 12px; margin-top: 12px; display: grid; place-items: center; color: var(--muted); animation: none; background: var(--surface-2)">
              <span class="small">{{ STORE_ADDRESS }}</span>
            </div>
          </div>
          <div class="card card-pad">
            <h3>Bantuan Cepat</h3>
            <div class="stack mt-1">
              <RouterLink class="small" to="/faq">Pertanyaan Umum (FAQ)</RouterLink>
              <RouterLink class="small" to="/orders">Cek Status Pesanan</RouterLink>
              <RouterLink class="small" to="/promo">Promo & Voucher</RouterLink>
              <RouterLink class="small" to="/products">Katalog Produk</RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
