<script setup lang="ts">
import { inject } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'

const emit = defineEmits<{ inicio: [] }>()
const router = inject(routerKey, null)
const route = inject(routeLocationKey, null)

function irInicio() {
  emit('inicio')
  if (router && route?.path !== '/') {
    void router.push('/')
  }
}
</script>

<template>
  <footer class="pie-global">
    <div class="pie-global__contenedor">
      <a href="/" aria-label="Inicio de BanduAirlines" @click.prevent="irInicio">
        <img src="/busqueda/logo-banduairlines.png" alt="BanduAirlines" width="260" height="73" />
      </a>
      <p>© {{ new Date().getFullYear() }} BanduAirlines Chile. Universidad de La Frontera, Temuco.</p>
      <img class="pie-global__ufro" src="/busqueda/ufro.webp" alt="Universidad de La Frontera" width="72" height="72" />
    </div>
  </footer>
</template>

<style scoped>
.pie-global {
  position: relative;
  margin-top: auto;
  background: var(--color-bg-surface);
  border-top: 1px solid var(--color-border);
}

.pie-global::after {
  content: '';
  position: absolute;
  bottom: 0;
  right: 0;
  border: solid transparent;
  border-width: 0 0 38px 38px;
  border-bottom-color: var(--color-secondary);
}

.pie-global__contenedor {
  display: flex;
  align-items: center;
  gap: 22px;
  width: min(1120px, max(980px, 68.6%), calc(100% - 64px));
  margin-inline: auto;
  padding: 12px 0 18px;
  font-size: clamp(12px, .84vw, 14px);
}

.pie-global p {
  margin: 0;
  font-size: .9em;
  color: var(--color-text-muted);
}

.pie-global a img {
  display: block;
  width: clamp(128px, 11vw, 180px);
  height: auto;
}

.pie-global__ufro {
  display: block;
  width: clamp(44px, 4vw, 72px);
  height: auto;
  margin-left: auto;
}

@media (max-width: 960px) {
  .pie-global__contenedor {
    gap: 12px;
    width: calc(100% - 32px);
    padding-bottom: 22px;
  }
  .pie-global p {
    line-height: var(--line-height-normal);
  }
  .pie-global::after {
    border-width: 0 0 24px 24px;
  }
}

@media (max-width: 580px) {
  .pie-global__contenedor {
    display: grid;
    grid-template-columns: 1fr auto;
  }
  .pie-global p {
    grid-row: 2;
    grid-column: 1 / -1;
  }
}
</style>
