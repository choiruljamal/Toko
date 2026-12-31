<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { cartCount } from '../store/cart'
import { auth, logout } from '../store/auth'
import { toast } from '../store/toasts'
import ProfileModal from './ProfileModal.vue'

const router = useRouter()

const mobileOpen = ref(false)
const userOpen = ref(false)
const profileOpen = ref(false)

const navLinks = computed(() => {
  if (auth.loggedIn && auth.role === 'user') {
    return [
      { to: '/', label: 'Produk' },
      { to: '/orders', label: 'Pesanan Saya' },
      { to: '/about', label: 'Tentang' },
    ]
  }
  return [
    { to: '/', label: 'Produk' },
    { to: '/about', label: 'Tentang' },
  ]
})

function handleLogout() {
  logout()
  userOpen.value = false
  mobileOpen.value = false
  toast.success('Anda berhasil keluar.')
  router.push('/login')
}

function closeAll() {
  userOpen.value = false
  mobileOpen.value = false
}

function handleScroll() {
  if (userOpen.value || mobileOpen.value) closeAll()
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <header class="navbar">
    <div class="container">
      <div class="navbar-inner">
        <RouterLink class="brand" to="/" @click="closeAll">
          <span class="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M13 3 4 14h6l-1 7 9-11h-6z" fill="currentColor" stroke="none" />
            </svg>
          </span>
          <span>
            Jamal Elektronik Store
          </span>
        </RouterLink>

        <nav class="nav-center" aria-label="Navigasi utama">
          <ul class="nav-links">
            <li v-for="link in navLinks" :key="link.to">
              <RouterLink :to="link.to" @click="closeAll">{{ link.label }}</RouterLink>
            </li>
          </ul>
        </nav>

        <div class="nav-actions" style="margin-left: auto">
          <RouterLink
            v-if="auth.loggedIn && auth.role === 'user'"
            class="btn-icon cart-badge"
            to="/cart"
            aria-label="Keranjang"
            @click="closeAll"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none" />
              <path d="M3 4h2l2.4 11h10.2L19 8H6" />
            </svg>
            <span v-if="cartCount > 0" class="count">{{ cartCount }}</span>
          </RouterLink>

          <RouterLink v-if="!auth.loggedIn" class="btn btn-primary" to="/login" @click="closeAll">
            Login
          </RouterLink>

          <template v-else>
            <div class="dropdown" :class="{ open: userOpen }">
              <button class="btn btn-primary btn-sm" style="border-radius: 999px" @click="userOpen = !userOpen">
                <img v-if="auth.avatar" :src="auth.avatar" alt="Foto profil" style="width: 20px; height: 20px; border-radius: 50%; object-fit: cover; display: block" />
                <span v-else class="avatar" style="width: 20px; height: 20px; font-size: 10px; border-radius: 50%; background: rgba(255,255,255,0.2); display: grid; place-items: center">
                  {{ (auth.name || 'U').slice(0, 1).toUpperCase() }}
                </span>
                {{ (auth.name || 'Akun').split(' ')[0] }}
              </button>

              <div class="dropdown-menu" style="min-width: 240px">
                <div style="padding: 10px 12px; border-bottom: 1px solid var(--border); margin-bottom: 6px">
                  <div class="small muted" style="font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px">Profil Akun</div>
                  <b style="color: var(--ink); font-size: 14px; display: block">{{ auth.name || 'Pengguna' }}</b>
                  <div class="small muted">{{ auth.email || '-' }}</div>
                  <div class="small muted">{{ auth.phone || '-' }}</div>
                  <div class="small" style="margin-top: 6px">
                    <span class="badge badge-primary">{{ auth.role || 'user' }}</span>
                  </div>
                </div>
                <RouterLink v-if="auth.role === 'user'" to="/dashboard" @click="userOpen = false">Dashboard Saya</RouterLink>
                <RouterLink v-if="auth.role === 'user'" to="/orders" @click="userOpen = false">Pesanan Saya</RouterLink>
                <RouterLink v-if="auth.role === 'admin'" to="/admin" @click="userOpen = false">Panel Kasir (Admin)</RouterLink>
                <RouterLink v-if="auth.role === 'operator'" to="/operator" @click="userOpen = false">Panel Bos (Operator)</RouterLink>
                <button type="button" @click="userOpen = false; profileOpen = true">Edit Profil</button>
                <div class="sep"></div>
                <button @click="handleLogout">Logout</button>
              </div>
            </div>

            <button class="btn btn-sm" style="color: var(--danger); border-color: var(--border-strong)" @click="handleLogout">
              Logout
            </button>
          </template>

          <button class="btn-icon mobile-menu-btn" aria-label="Menu" @click="mobileOpen = !mobileOpen">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
        </div>
      </div>
    </div>

    <div v-if="mobileOpen" class="mobile-panel">
      <RouterLink v-for="link in navLinks" :key="link.to" :to="link.to" @click="mobileOpen = false">{{ link.label }}</RouterLink>
      <RouterLink v-if="!auth.loggedIn" to="/login" @click="mobileOpen = false">Login</RouterLink>
      <button v-else class="btn btn-ghost btn-sm mt-1" style="color: var(--danger); width: 100%; justify-content: flex-start" @click="handleLogout">Keluar</button>
    </div>
  </header>

  <ProfileModal v-model:open="profileOpen" />
</template>

<style scoped>
.nav-center {
  margin-left: 16px;
}

@media (max-width: 760px) {
  .nav-center {
    display: none;
  }
}
</style>
