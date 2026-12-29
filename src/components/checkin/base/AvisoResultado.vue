<script setup lang="ts">
import IconoEstado from './IconoEstado.vue'

defineProps<{
  tono: 'exito' | 'advertencia' | 'peligro'
  titulo: string
}>()
</script>

<template>
  <section class="aviso">
    <IconoEstado :tono="tono" />
    <h1 class="aviso__titulo" tabindex="-1">{{ titulo }}</h1>
    <div v-if="$slots.default" class="aviso__texto"><slot /></div>
    <div v-if="$slots.insignia" class="aviso__insignia"><slot name="insignia" /></div>
  </section>
</template>

<style scoped>
.aviso {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 37px 32px 36px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-tarjeta);
  background: var(--color-superficie);
  text-align: center;
}

.aviso__titulo {
  margin: 4px 0 0;
  font-family: var(--font-family-base);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-navy);
}

.aviso__titulo:focus {
  outline: none;
}

.aviso__texto {
  max-width: 760px;
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.aviso__insignia {
  margin-top: 4px;
}
</style>
