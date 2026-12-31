<script setup>
import { computed, ref } from 'vue'
import { useRouter, useRoute, RouterLink } from 'vue-router'
import { authenticate, logout } from '../store/auth'
import { toast } from '../store/toasts'

const props = defineProps({
  portalRole: { type: String, default: 'user' },
})

const router = useRouter()
const route = useRoute()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const authError = ref('')
const errors = ref({})

const isStaffPortal = computed(() => props.portalRole === 'admin' || props.portalRole === 'operator')

const portalHeading = computed(() => {
  if (props.portalRole === 'admin') return 'Login Admin (Kasir)'
  if (props.portalRole === 'operator') return 'Login Operator (Bos)'
  return 'Masuk sebagai User'
})

const portalSubheading = computed(() => {
  if (props.portalRole === 'admin') return 'Masuk untuk mengakses panel kasir, transaksi, dan kelola produk.'
  if (props.portalRole === 'operator') return 'Masuk untuk mengakses laporan penjualan, akun, dan kontrol toko.'
  return 'Khusus akun User (Pelanggan). Gunakan email dan password akun pelanggan Anda untuk berbelanja.'
})

function validate() {
  const e = {}
  if (!email.value.trim()) e.email = 'Email wajib diisi.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) e.email = 'Format email tidak valid.'
  if (!password.value) e.password = 'Password wajib diisi.'
  errors.value = e
  return Object.keys(e).length === 0
}

function roleDashboard(role) {
  if (role === 'admin') return '/admin'
  if (role === 'operator') return '/operator'
  return '/'
}

async function submit() {
  authError.value = ''
  if (!validate()) return
  submitting.value = true
  try {
    const result = authenticate(email.value, password.value)
    if (!result.ok) {
      authError.value = result.msg
      toast.error(result.msg)
      return
    }
    const role = result.user.role || 'user'

    if (isStaffPortal.value && role !== props.portalRole) {
      logout()
      authError.value = `Akun ini bukan akun ${props.portalRole === 'admin' ? 'Admin' : 'Operator'}.`
      toast.error(authError.value)
      return
    }

    if (!isStaffPortal.value && role !== 'user') {
      logout()
      authError.value = 'Halaman login ini khusus akun User (Pelanggan).'
      toast.error(authError.value)
      return
    }

    toast.success(`Login berhasil! Selamat datang, ${result.user.name}.`)

    if (isStaffPortal.value) {
      return
    }

    const defaultRoute = roleDashboard(role)
    const requestedRedirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    let safeRedirect =
      requestedRedirect && !requestedRedirect.startsWith('/login') && requestedRedirect !== '/register'
        ? requestedRedirect
        : ''

    if (role !== 'admin' && safeRedirect.startsWith('/admin')) safeRedirect = ''
    if (role !== 'operator' && safeRedirect.startsWith('/operator')) safeRedirect = ''
    if (role === 'user' && ['/', '/user', '/beranda'].includes(safeRedirect)) safeRedirect = ''

    router.push(safeRedirect || defaultRoute)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="login-shell">
    <div class="login-card animate-in" style="max-width: 460px">
      <div class="login-logo">
        <RouterLink class="brand" to="/" style="justify-content: center">
          <span class="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M13 3 4 14h6l-1 7 9-11h-6z" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span>Jamal Elektronik Store</span>
        </RouterLink>
      </div>

      <div class="card card-pad">
        <div class="login-header">
          <span v-if="isStaffPortal" class="badge badge-primary" style="margin-bottom: 8px">
            {{ portalRole === 'admin' ? 'Akses Admin' : 'Akses Operator' }}
          </span>
          <h1>{{ portalHeading }}</h1>
          <p class="small muted">{{ portalSubheading }}</p>
        </div>

        <div v-if="authError" class="login-alert">{{ authError }}</div>

        <form @submit.prevent="submit" novalidate>
          <div class="field">
            <label class="label" for="login-email">Email <span class="req">*</span></label>
            <input
              id="login-email"
              v-model="email"
              type="email"
              class="input"
              :class="{ invalid: errors.email }"
              placeholder="nama@email.com"
              autocomplete="email"
            />
            <div v-if="errors.email" class="error">{{ errors.email }}</div>
          </div>

          <div class="field">
            <label class="label" for="login-password">Password <span class="req">*</span></label>
            <div class="password-wrap">
              <input
                id="login-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                class="input"
                :class="{ invalid: errors.password }"
                placeholder="Masukkan password"
                autocomplete="current-password"
              />
              <button type="button" class="toggle-pass" @click="showPassword = !showPassword">
                {{ showPassword ? 'Tutup' : 'Lihat' }}
              </button>
            </div>
            <div v-if="errors.password" class="error">{{ errors.password }}</div>
          </div>

          <button type="submit" class="btn btn-primary btn-block btn-lg" :disabled="submitting">
            {{ submitting ? 'Memproses...' : 'Masuk' }}
          </button>
        </form>

        <p v-if="!isStaffPortal" class="center small muted mt-2" style="margin-bottom: 0">
          Belum punya akun pelanggan? <RouterLink to="/register">Daftar Sekarang</RouterLink>
        </p>
      </div>

      <p class="center small mt-2">
        <RouterLink to="/" class="muted">← Kembali ke Toko</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.login-header {
  text-align: center;
  margin-bottom: 20px;
}

.login-header h1 {
  font-size: 22px;
  margin: 0 0 6px;
}

.login-header p {
  margin: 0;
}

.login-alert {
  background: var(--danger-light);
  color: #b91c1c;
  border: 1px solid #fecaca;
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 14px;
}

.password-wrap {
  position: relative;
}

.password-wrap .input {
  padding-right: 64px;
}

.toggle-pass {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: var(--surface-2);
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 6px;
}
</style>
