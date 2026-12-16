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
  font-family: var(--fuente);
  font-size: 18px;
  font-weight: 700;
  line-height: 25px;
  letter-spacing: normal;
  color: var(--color-navy);
}
</style>
