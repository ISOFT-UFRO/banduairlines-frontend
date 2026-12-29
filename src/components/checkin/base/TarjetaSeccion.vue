<script setup lang="ts">
defineProps<{
  titulo?: string
}>()
</script>

<template>
  <section class="tarjeta">
    <h2 v-if="titulo" class="tarjeta__titulo">{{ titulo }}</h2>
    <slot />
  </section>
</template>

<style scoped>
.tarjeta {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: var(--relleno-tarjeta);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-tarjeta);
  background: var(--color-superficie);
}

.tarjeta__titulo {
  margin: 0;
  font-family: var(--font-family-base);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-navy);
}
</style>
