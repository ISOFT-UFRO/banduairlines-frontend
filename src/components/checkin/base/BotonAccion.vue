<script setup lang="ts">
withDefaults(
  defineProps<{
    variante?: 'primario' | 'secundario' | 'peligro' | 'contorno' | 'texto'
    tipo?: 'button' | 'submit'
    deshabilitado?: boolean
    cargando?: boolean
    bloque?: boolean
  }>(),
  {
    variante: 'secundario',
    tipo: 'button',
    deshabilitado: false,
    cargando: false,
    bloque: false,
  },
)
</script>

<template>
  <button
    :type="tipo"
    class="boton"
    :class="[`boton--${variante}`, { 'boton--bloque': bloque }]"
    :disabled="deshabilitado || cargando"
    :aria-busy="cargando || undefined"
  >
    <span v-if="cargando" class="boton__spinner" aria-hidden="true" />
    <slot />
  </button>
</template>

<style scoped>
.boton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 11px 20px;
  border: 1px solid transparent;
  border-radius: var(--radio-control);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.15s,
    border-color 0.15s,
    color 0.15s;
}

.boton--bloque {
  width: 100%;
}

.boton:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.boton--primario {
  background: var(--color-primario);
  color: var(--color-text-inverse);
}

.boton--primario:hover:not(:disabled) {
  background: var(--color-primario-hover);
}

.boton--peligro {
  background: var(--color-peligro);
  color: var(--color-text-inverse);
}

.boton--peligro:hover:not(:disabled) {
  background: var(--color-peligro-hover);
}

.boton--secundario {
  border-color: var(--color-borde);
  background: var(--color-superficie);
  color: var(--color-navy);
}

.boton--secundario:hover:not(:disabled) {
  border-color: var(--color-texto-tenue);
}

.boton--contorno {
  border-color: var(--color-primario);
  background: var(--color-superficie);
  color: var(--color-primario);
}

.boton--contorno:hover:not(:disabled) {
  background: var(--color-info-suave);
}

.boton--texto {
  background: transparent;
  color: var(--color-primario);
}

.boton--texto:hover:not(:disabled) {
  background: var(--color-info-suave);
}

.boton__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: girar 0.7s linear infinite;
}

@keyframes girar {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .boton__spinner {
    animation-duration: 2s;
  }
}
</style>
