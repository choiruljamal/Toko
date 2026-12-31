import { createRouter, createWebHistory } from 'vue-router'
import { auth } from '../store/auth'
import { STORE_NAME } from '../utils/format'

import ProductsView from '../views/ProductsView.vue'
import ProductDetailView from '../views/ProductDetailView.vue'
import PromoView from '../views/PromoView.vue'
import CartView from '../views/CartView.vue'
import CheckoutView from '../views/CheckoutView.vue'
import OrderSuccessView from '../views/OrderSuccessView.vue'
import OrdersView from '../views/OrdersView.vue'
import WishlistView from '../views/WishlistView.vue'
import AccountView from '../views/AccountView.vue'
import LoginSelectView from '../views/LoginSelectView.vue'
import RegisterView from '../views/RegisterView.vue'
import AdminView from '../views/AdminView.vue'
import OperatorView from '../views/OperatorView.vue'
import AboutView from '../views/AboutView.vue'
import ContactView from '../views/ContactView.vue'
import FaqView from '../views/FaqView.vue'
import NotFoundView from '../views/NotFoundView.vue'

function redirectToLogin(to) {
  return { name: 'login', query: to.query }
}

function roleHome(role) {
  if (role === 'admin') return { name: 'admin' }
  if (role === 'operator') return { name: 'operator' }
  return { name: 'home' }
}

const routes = [
  { path: '/', name: 'home', component: ProductsView, meta: { title: 'Beranda', public: true } },
  { path: '/products', name: 'products', component: ProductsView, meta: { title: 'Produk', public: true } },
  { path: '/product/:id', name: 'product-detail', component: ProductDetailView, meta: { title: 'Detail Produk', public: true } },
  { path: '/about', name: 'about', component: AboutView, meta: { title: 'Tentang Kami', public: true } },
  { path: '/contact', name: 'contact', component: ContactView, meta: { title: 'Kontak', public: true } },
  { path: '/faq', name: 'faq', component: FaqView, meta: { title: 'FAQ', public: true } },
  { path: '/promo', name: 'promo', component: PromoView, meta: { title: 'Promo & Diskon', public: true } },
  { path: '/cart', name: 'cart', component: CartView, meta: { title: 'Keranjang', requireLogin: true } },
  { path: '/checkout', name: 'checkout', component: CheckoutView, meta: { title: 'Checkout', requireLogin: true } },
  { path: '/order-success/:id', name: 'order-success', component: OrderSuccessView, meta: { title: 'Pesanan Berhasil', requireLogin: true } },
  { path: '/orders', name: 'orders', component: OrdersView, meta: { title: 'Pesanan Saya', requireLogin: true } },
  { path: '/wishlist', name: 'wishlist', component: WishlistView, meta: { title: 'Wishlist', requireLogin: true } },
  { path: '/dashboard', name: 'dashboard', component: AccountView, meta: { title: 'Dashboard Pelanggan', requireLogin: true, role: 'user' } },
  { path: '/account', redirect: { name: 'dashboard' } },
  { path: '/login', name: 'login', component: LoginSelectView, meta: { title: 'Masuk', public: true, hideChrome: true } },
  { path: '/login/user', redirect: redirectToLogin },
  { path: '/login/admin', redirect: '/admin' },
  { path: '/login/operator', redirect: '/operator' },
  { path: '/register', name: 'register', component: RegisterView, meta: { title: 'Daftar Akun', public: true, hideChrome: true } },
  { path: '/admin', name: 'admin', component: AdminView, meta: { title: 'Panel Kasir (Admin)', public: true, hideChrome: true } },
  { path: '/operator', name: 'operator', component: OperatorView, meta: { title: 'Panel Bos (Operator)', public: true, hideChrome: true } },
  { path: '/oporator', redirect: '/operator' },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView, meta: { title: 'Halaman Tidak Ditemukan', public: true } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0, behavior: 'smooth' }
  },
})

router.beforeEach((to, from, next) => {
  const title = to.meta?.title ? `${to.meta.title} - ${STORE_NAME}` : STORE_NAME
  document.title = title

  if ((to.name === 'login' || to.name === 'register') && auth.loggedIn) {
    return next(roleHome(auth.role))
  }

  if (to.meta?.role) {
    const role = to.meta.role
    if (!auth.loggedIn) {
      return next({ name: 'login', query: { redirect: to.fullPath } })
    }
    if (auth.role !== role) {
      return next(roleHome(auth.role))
    }
  }

  if (to.meta?.requireLogin && !auth.loggedIn) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  if (!auth.loggedIn && !to.meta?.public) {
    return next({ name: 'login', query: { redirect: to.fullPath } })
  }

  next()
})

export default router
