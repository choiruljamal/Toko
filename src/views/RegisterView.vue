<script setup>
import { reactive, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { register } from '../store/auth'
import { toast } from '../store/toasts'
import { claimVoucher } from '../store/vouchers'

const router = useRouter()

const form = reactive({ name: '', email: '', phone: '', password: '', confirm: '' })
const errors = ref({})
const submitting = ref(false)

function validate() {
  const e = {}
  if (!form.name.trim()) e.name = 'Nama wajib diisi.'
  if (!form.email.trim()) e.email = 'Email wajib diisi.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = 'Format email tidak valid.'
  if (!form.phone.trim()) e.phone = 'Nomor telepon wajib diisi.'
  if (!form.password) e.password = 'Password wajib diisi.'
  else if (form.password.length < 6) e.password = 'Password minimal 6 karakter.'
  if (form.password !== form.confirm) e.confirm = 'Konfirmasi password tidak sama.'
  errors.value = e
  return Object.keys(e).length === 0
}

function submit() {
  if (!validate()) return
  submitting.value = true
  try {
    const result = register({ name: form.name, email: form.email, phone: form.phone, password: form.password })
    if (!result.ok) {
      toast.error(result.msg)
      errors.value = { email: result.msg }
      return
    }
    claimVoucher('NEWUSER25K')
    toast.success('Akun berhasil dibuat! Voucher pendaftaran kamu sudah diklaim.')
    router.push('/')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="login-shell">
    <div class="login-card animate-in" style="max-width: 480px">
      <div class="login-logo">
        <RouterLink class="brand" to="/" style="justify-content: center">
          <span class="brand-mark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 3 4 14h6l-1 7 9-11h-6z" fill="currentColor" stroke="none" /></svg></span>
          <span>Jamal Elektronik<small>Store</small></span>
        </RouterLink>
      </div>

      <div class="login-role-banner" style="background: linear-gradient(135deg, var(--slate), var(--primary))">
        <h2>Daftar Akun Baru</h2>
        <p>Gratis! Dapatkan voucher pendaftaran Rp25.000 + promo member.</p>
      </div>

      <div class="card card-pad">
        <form @submit.prevent="submit" novalidate>
          <div class="field">
            <label class="label" for="r-name">Nama Lengkap <span class="req">*</span></label>
            <input id="r-name" v-model="form.name" class="input" :class="{ invalid: errors.name }" placeholder="Nama kamu" autocomplete="name" />
            <div v-if="errors.name" class="error">{{ errors.name }}</div>
          </div>
          <div class="field">
            <label class="label" for="r-email">Email <span class="req">*</span></label>
            <input id="r-email" v-model="form.email" type="email" class="input" :class="{ invalid: errors.email }" placeholder="nama@email.com" autocomplete="email" />
            <div v-if="errors.email" class="error">{{ errors.email }}</div>
          </div>
          <div class="field">
            <label class="label" for="r-phone">Nomor Telepon <span class="req">*</span></label>
            <input id="r-phone" v-model="form.phone" class="input" :class="{ invalid: errors.phone }" placeholder="08xxxxxxxxxx" autocomplete="tel" />
            <div v-if="errors.phone" class="error">{{ errors.phone }}</div>
          </div>
          <div class="field">
            <label class="label" for="r-password">Password <span class="req">*</span></label>
            <input id="r-password" v-model="form.password" type="password" class="input" :class="{ invalid: errors.password }" placeholder="Minimal 6 karakter" autocomplete="new-password" />
            <div v-if="errors.password" class="error">{{ errors.password }}</div>
          </div>
          <div class="field">
            <label class="label" for="r-confirm">Konfirmasi Password <span class="req">*</span></label>
            <input id="r-confirm" v-model="form.confirm" type="password" class="input" :class="{ invalid: errors.confirm }" placeholder="Ulangi password" autocomplete="new-password" />
            <div v-if="errors.confirm" class="error">{{ errors.confirm }}</div>
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-lg" :disabled="submitting">{{ submitting ? 'Membuat akun...' : 'Daftar Sekarang' }}</button>
        </form>

        <p class="center small muted mt-2">
          Sudah punya akun? <RouterLink to="/login">Masuk di sini</RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>
