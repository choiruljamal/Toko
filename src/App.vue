<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppNavbar from './components/AppNavbar.vue'
import AppFooter from './components/AppFooter.vue'
import ToastContainer from './components/ToastContainer.vue'
import ReceiptPrint from './components/ReceiptPrint.vue'

const route = useRoute()
const hideChrome = computed(() => !!route.meta?.hideChrome)
</script>

<template>
  <AppNavbar v-if="!hideChrome" />

  <main class="app-main">
    <router-view v-slot="{ Component, route: r }">
      <transition name="page" mode="out-in">
        <component :is="Component" :key="r.path" />
      </transition>
    </router-view>
  </main>

  <AppFooter v-if="!hideChrome" />
  <ToastContainer />
  <ReceiptPrint />
</template>
