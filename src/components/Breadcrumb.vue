<script setup>
defineProps({ items: { type: Array, default: () => [] } })
</script>

<template>
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <RouterLink to="/">Beranda</RouterLink>
    <template v-for="(item, i) in items" :key="i">
      <span class="sep">/</span>
      <RouterLink v-if="item.to && i < items.length - 1" :to="item.to">{{ item.label }}</RouterLink>
      <span v-else>{{ item.label }}</span>
    </template>
  </nav>
</template>
