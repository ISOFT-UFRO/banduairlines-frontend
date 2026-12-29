<script setup lang="ts">
import ContadorNumerico from './base/ContadorNumerico.vue'
import { AYUDA_BEBES, OPCIONES_PASAJEROS } from '../../constants/busqueda/pasajeros'
import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'

const props = withDefaults(
  defineProps<{
    modelValue: PasajerosBusqueda
    maxAsientos?: number
  }>(),
  {
    maxAsientos: 9,
  },
)

const emit = defineEmits<{
  'update:modelValue': [pasajeros: PasajerosBusqueda]
}>()

function limites(campo: keyof PasajerosBusqueda): { min: number; max: number } {
  const { cantidadAdultos, cantidadNinos, cantidadBebes } = props.modelValue
  const asientosLibres = props.maxAsientos - (cantidadAdultos + cantidadNinos)

  switch (campo) {
    case 'cantidadAdultos':
      return { min: Math.max(1, cantidadBebes), max: cantidadAdultos + asientosLibres }
    case 'cantidadNinos':
      return { min: 0, max: cantidadNinos + asientosLibres }
    case 'cantidadBebes':
      return { min: 0, max: cantidadAdultos }
  }
}

function actualizar(campo: keyof PasajerosBusqueda, valor: number) {
  emit('update:modelValue', { ...props.modelValue, [campo]: valor })
}
</script>

<template>
  <fieldset class="selector-pasajeros">
    <legend class="selector-pasajeros__titulo">Pasajeros</legend>

    <div class="selector-pasajeros__caja">
      <div
        v-for="opcion in OPCIONES_PASAJEROS"
        :key="opcion.tipo"
        class="selector-pasajeros__fila"
      >
        <div class="selector-pasajeros__texto">
          <span class="selector-pasajeros__etiqueta">{{ opcion.etiqueta }}</span>
          <span class="selector-pasajeros__descripcion">{{ opcion.descripcion }}</span>
        </div>
        <ContadorNumerico
          :model-value="modelValue[opcion.campo]"
          :min="limites(opcion.campo).min"
          :max="limites(opcion.campo).max"
          :etiqueta="opcion.etiqueta.toLowerCase()"
          @update:model-value="actualizar(opcion.campo, $event)"
        />
      </div>

      <p class="selector-pasajeros__ayuda">
        <span class="selector-pasajeros__icono" aria-hidden="true">?</span>
        {{ AYUDA_BEBES }}
      </p>
    </div>
  </fieldset>
</template>

<style scoped>
.selector-pasajeros {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.selector-pasajeros__titulo {
  margin-bottom: 8px;
  padding: 0;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
  color: var(--color-text-primary);
}

.selector-pasajeros__caja {
  padding: 0 14px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-surface);
}

.selector-pasajeros__fila {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 0;
  border-bottom: 1px solid var(--color-border);
}

.selector-pasajeros__texto {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.selector-pasajeros__etiqueta {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.selector-pasajeros__descripcion {
  font-size: var(--font-size-2xs);
  color: var(--color-text-secondary);
}

.selector-pasajeros__ayuda {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 12px 0 14px;
  font-size: var(--font-size-2xs);
  color: var(--color-text-secondary);
}

.selector-pasajeros__icono {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 13px;
  height: 13px;
  border: 1px solid var(--color-text-secondary);
  border-radius: 50%;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
}
</style>
