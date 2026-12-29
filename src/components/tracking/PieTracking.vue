<script setup lang="ts">
import { inject } from 'vue'
import { RouterLink, routerKey } from 'vue-router'

const tieneRouter = inject(routerKey, null) !== null
const anio = new Date().getFullYear()
</script>

<template>
  <footer v-if="tieneRouter" class="pie-tracking">
    <div class="pie-tracking__contenedor">
      <RouterLink to="/" class="pie-tracking__logo" aria-label="Inicio de BanduAirlines">
        <img src="/busqueda/logo-banduairlines.png" alt="BanduAirlines" width="260" height="73" />
      </RouterLink>
      <p class="pie-tracking__texto">© {{ anio }} BanduAirlines Chile. Universidad de La Frontera, Temuco.</p>
      <img
        class="pie-tracking__ufro"
        src="/busqueda/ufro.webp"
        alt="Universidad de La Frontera"
        width="72"
        height="72"
      />
    </div>
  </footer>
</template>

<style scoped>
.pie-tracking {
  position: relative;
  margin-top: clamp(40px, 3.65vw, 72px);
  background: var(--color-bg-surface);
  border-top: 1px solid var(--color-border);
}
.pie-tracking::after {
  content: '';
  position: absolute;
  bottom: 0;
  right: 0;
  border: solid transparent;
  border-width: 0 0 38px 38px;
  border-bottom-color: var(--color-secondary);
}
.pie-tracking__contenedor {
  width: min(1120px, max(980px, 68.6%), calc(100% - 64px));
  margin-inline: auto;
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 14px 0 22px;
}
.pie-tracking__texto {
  margin: 0;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}
.pie-tracking__logo img {
  display: block;
  width: clamp(128px, 11vw, 180px);
  height: auto;
}
.pie-tracking__ufro {
  margin-left: auto;
  object-fit: contain;
  width: clamp(56px, 5.1vw, 82px);
  height: auto;
}
@media (max-width: 980px) {
  .pie-tracking__contenedor {
    width: calc(100% - 48px);
  }
}
@media (max-width: 720px) {
  .pie-tracking__contenedor {
    width: calc(100% - 32px);
    gap: 12px;
    padding-bottom: 22px;
  }
  .pie-tracking__texto {
    line-height: var(--line-height-relaxed);
  }
  .pie-tracking::after {
    border-width: 0 0 24px 24px;
  }
}
@media (max-width: 530px) {
  .pie-tracking__contenedor {
    display: grid;
    grid-template-columns: 1fr auto;
  }
  .pie-tracking__texto {
    grid-row: 2;
    grid-column: 1 / -1;
  }
}
</style>
