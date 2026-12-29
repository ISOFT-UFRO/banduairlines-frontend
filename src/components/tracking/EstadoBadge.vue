<script setup lang="ts">
import { ETIQUETA_ESTADO } from '../../utils/tracking/estados'
import type { EstadoVuelo } from '../../types/tracking/tracking'

withDefaults(defineProps<{ estado: EstadoVuelo; tamano?: 'normal' | 'grande' }>(), { tamano: 'normal' })

const ICONO: Record<EstadoVuelo, string> = {
  PROGRAMADO: '○',
  EMBARCANDO: '➜',
  DESPEGADO: '↗',
  EN_VUELO: '✈',
  ATERRIZADO: '✓',
  RETRASADO: '!',
  CANCELADO: '✕',
}
</script>

<template>
  <span class="estado" :class="[`estado--${estado.toLowerCase()}`, `estado--${tamano}`]">
    <span class="estado__icono" aria-hidden="true">{{ ICONO[estado] }}</span>
    {{ ETIQUETA_ESTADO[estado] }}
  </span>
</template>

<style scoped>
.estado {
  display: inline-flex;
  align-items: center;
  gap: 0.35em;
  border-radius: 999px;
  padding: 0.15em 0.7em;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
  white-space: nowrap;
  background: var(--fondo);
  color: var(--texto);
  border: 1px solid var(--borde);
}
.estado--grande {
  font-size: var(--font-size-base);
  padding: 0.3em 0.9em;
}
.estado__icono {
  font-size: 0.9em;
}
.estado--programado { --fondo: var(--color-bg-subtle); --texto: var(--color-text-secondary); --borde: var(--color-border-strong); }
.estado--embarcando { --fondo: var(--color-primary-soft); --texto: var(--color-info); --borde: var(--color-info-border); }
.estado--despegado  { --fondo: var(--color-teal-bg); --texto: var(--color-teal); --borde: var(--color-teal-border); }
.estado--en_vuelo   { --fondo: var(--color-info-bg); --texto: var(--color-info); --borde: var(--color-info-border); }
.estado--aterrizado { --fondo: var(--color-success-bg); --texto: var(--color-success); --borde: var(--color-success-border); }
.estado--retrasado  { --fondo: var(--color-warning-bg); --texto: var(--color-warning); --borde: var(--color-warning-border); }
.estado--cancelado  { --fondo: var(--color-danger-bg); --texto: var(--color-danger); --borde: var(--color-danger-border); }
</style>
