<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

defineProps<{ volver: RouteLocationRaw }>()
</script>

<template>
  <section class="vacio">
    <div class="icono" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
        <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5V14a2 2 0 0 0 0-4Z" />
      </svg>
    </div>
    <h2 class="titulo">Aún no tienes tarjetas de embarque</h2>
    <p class="texto">
      Tus tarjetas de embarque aparecerán aquí una vez que realices el check-in de tu reserva.
    </p>
    <RouterLink :to="volver" class="enlace">Volver a Mis reservas</RouterLink>
  </section>
</template>

<style scoped>
.vacio {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 24px;
  background: #fff;
  border-radius: 8px;
  text-align: center;
}

.icono {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: 14px;
  border-radius: 50%;
  background: #b7c9df;
  color: #0b2559;
}

.titulo {
  margin: 0 0 12px;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: normal;
  color: #0b2559;
}

.texto {
  max-width: 410px;
  margin: 0 0 12px;
  font-size: 11px;
  line-height: 1.35;
  color: #1a1a1a;
}

.enlace {
  font-size: 10px;
  color: #005ae0;
  text-decoration: none;
}

.enlace:hover {
  text-decoration: underline;
}
</style>
