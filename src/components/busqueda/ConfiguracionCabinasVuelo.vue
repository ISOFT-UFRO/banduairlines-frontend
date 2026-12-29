<script setup lang="ts">
import { computed } from 'vue'
import { CLASES_CABINA } from '../../constants/busqueda/tarifas'
import type { CabinaBorrador } from '../../types/busqueda/programacion'
import type { ClaseCabina } from '../../types/busqueda/tarifas'
import { capacidadTotalCabinas } from '../../utils/busqueda/cabinas'

const props = defineProps<{
  totalAeronave?: number
  asientosAeronave?: Record<ClaseCabina, number>
  error?: string
  deshabilitado?: boolean
}>()

const cabinas = defineModel<CabinaBorrador[]>({ required: true })

const descripciones: Record<ClaseCabina, string> = {
  ECONOMY: 'Clase base',
  PREMIUM_ECONOMY: 'Mayor comodidad',
  BUSINESS: 'Servicio superior',
}

const totalAsignado = computed(() => capacidadTotalCabinas(cabinas.value))
const exceso = computed(() => !!props.totalAeronave && props.totalAeronave > 0 && totalAsignado.value > props.totalAeronave)

function etiqueta(clase: ClaseCabina) {
  return CLASES_CABINA.find(item => item.clase === clase)?.etiqueta ?? clase
}

function alternar(item: CabinaBorrador, habilitada: boolean) {
  item.habilitada = habilitada
  if (!habilitada) {
    item.capacidad = 0
    return
  }
  if (!item.capacidad || item.capacidad < 1) {
    const sugerida = props.asientosAeronave?.[item.claseCabina] ?? 0
    item.capacidad = sugerida > 0 ? sugerida : 1
  }
}
</script>

<template>
  <fieldset class="cab-bloque" :disabled="deshabilitado">
    <legend class="cab-titulo">Clases de cabina y capacidad</legend>
    <p class="cab-ayuda">
      Selecciona las clases disponibles para este vuelo (Economy, Premium Economy y Business) y asigna los cupos por clase.
    </p>

    <div class="cab-lista">
      <div v-for="item in cabinas" :key="item.claseCabina" class="cab-fila" :class="{ 'cab-fila--activa': item.habilitada }">
        <label class="cab-check">
          <input
            type="checkbox"
            :checked="item.habilitada"
            @change="alternar(item, ($event.target as HTMLInputElement).checked)"
          />
          <span>
            <strong>{{ etiqueta(item.claseCabina) }}</strong>
            <small>{{ descripciones[item.claseCabina] }}</small>
          </span>
        </label>

        <div class="cab-capacidad">
          <label :for="'cab-cap-' + item.claseCabina">Capacidad (asientos)</label>
          <input
            :id="'cab-cap-' + item.claseCabina"
            v-model.number="item.capacidad"
            type="number"
            min="1"
            step="1"
            inputmode="numeric"
            :disabled="!item.habilitada || deshabilitado"
            :aria-invalid="item.habilitada && (!Number.isInteger(item.capacidad) || item.capacidad < 1)"
          />
          <small v-if="asientosAeronave && asientosAeronave[item.claseCabina] > 0" class="cab-ref">
            Aeronave: {{ asientosAeronave[item.claseCabina] }} asientos
          </small>
        </div>
      </div>
    </div>

    <div class="cab-resumen">
      <span>Total asignado: <strong>{{ totalAsignado }}</strong> {{ totalAsignado === 1 ? 'asiento' : 'asientos' }}</span>
      <span v-if="totalAeronave && totalAeronave > 0" :class="{ 'cab-error': exceso }">
        Capacidad de la aeronave: <strong>{{ totalAeronave }}</strong> asientos
      </span>
    </div>

    <p v-if="error" class="cab-error" role="alert">{{ error }}</p>
  </fieldset>
</template>

<style scoped>
.cab-bloque {
  margin: 0;
  padding: 16px;
  border: 1px solid var(--color-border);
  border-radius: 10px;
  background: var(--color-bg-page);
  display: grid;
  gap: 12px;
}
.cab-titulo {
  padding: 0 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}
.cab-ayuda {
  margin: 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}
.cab-lista {
  display: grid;
  gap: 10px;
}
.cab-fila {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  background: var(--color-bg-surface);
}
.cab-fila--activa {
  border-color: var(--color-info-border);
  background: var(--color-primary-soft);
}
.cab-check {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}
.cab-check input {
  width: 18px;
  height: 18px;
  accent-color: var(--color-primary);
}
.cab-check span {
  display: grid;
  gap: 2px;
}
.cab-check strong {
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}
.cab-check small {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}
.cab-capacidad {
  display: grid;
  gap: 4px;
  justify-items: end;
}
.cab-capacidad label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
}
.cab-capacidad input {
  width: 120px;
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: 8px;
  background: var(--color-bg-surface);
  font: inherit;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  text-align: right;
}
.cab-capacidad input:disabled {
  background: var(--color-bg-subtle);
  color: var(--color-text-muted);
}
.cab-capacidad input[aria-invalid='true'] {
  border-color: var(--color-danger);
}
.cab-ref {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}
.cab-resumen {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}
.cab-error {
  margin: 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-danger);
}
@media (max-width: 560px) {
  .cab-fila {
    flex-direction: column;
    align-items: stretch;
  }
  .cab-capacidad {
    justify-items: start;
  }
  .cab-capacidad input {
    width: 100%;
    text-align: left;
  }
}
</style>
