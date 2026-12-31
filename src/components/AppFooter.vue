<script setup>
import { STORE_NAME, STORE_EMAIL, STORE_PHONE, STORE_ADDRESS } from '../utils/format'
</script>

<template>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-compact">
        <div>
          <strong class="footer-brand">{{ STORE_NAME }}</strong>
          <p class="footer-address">{{ STORE_ADDRESS }}</p>
        </div>

        <div class="footer-contact">
          <a :href="'tel:' + STORE_PHONE.replace(/\s/g, '')">{{ STORE_PHONE }}</a>
          <span>·</span>
          <a :href="'mailto:' + STORE_EMAIL">{{ STORE_EMAIL }}</a>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© {{ new Date().getFullYear() }} {{ STORE_NAME }}. Semua hak cipta dilindungi.</span>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer-compact {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  padding: 28px 0 20px;
}

.footer-brand {
  color: #f8fafc;
  font-size: 16px;
  display: block;
  margin-bottom: 4px;
}

.footer-address {
  margin: 0;
  color: #cbd5e1;
  font-size: 13.5px;
}

.footer-contact {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 13.5px;
  color: #cbd5e1;
}

.footer-contact a {
  color: #f8fafc;
}

.footer-contact a:hover {
  color: #99f6e4;
}
</style>
