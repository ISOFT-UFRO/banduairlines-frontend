<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'

defineProps<{
  titulo: string
  subtitulo: string
}>()

const route = useRoute()
const enlaces = [
  { nombre: 'busqueda-vuelo-cabinas', etiqueta: 'Configurar cabinas' },
]
</script>

<template>
  <header class="adm-cabecera">
    <nav class="adm-nav" aria-label="Gestión de vuelos">
      <RouterLink
        v-for="enlace in enlaces"
        :key="enlace.nombre"
        :to="{ name: enlace.nombre }"
        :aria-current="route.name === enlace.nombre ? 'page' : undefined"
      >
        {{ enlace.etiqueta }}
      </RouterLink>
      <RouterLink to="/administracion" class="adm-nav__panel">Panel de Administración</RouterLink>
    </nav>
    <h1>{{ titulo }}</h1>
    <p>{{ subtitulo }}</p>
  </header>
</template>

<style scoped>
.adm-cabecera { display: grid; gap: 8px; }
.adm-cabecera h1 { margin: 0; font-size: var(--font-size-xl); }
.adm-cabecera p { margin: 0; font-size: var(--font-size-sm); color: var(--color-text-secondary); }
.adm-nav { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 4px; }
.adm-nav a {
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}
.adm-nav a[aria-current='page'] {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-text-inverse);
}
.adm-nav .adm-nav__panel { margin-left: auto; border-color: transparent; background: transparent; color: var(--color-primary); }
</style>
