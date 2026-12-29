<script setup lang="ts">
import { computed } from 'vue'
import type { TramoItinerario } from '../../../types/checkin/itinerario'
import { pluralizar } from '../../../utils/checkin/cancelacion'
import { formatearHora } from '../../../utils/checkin/fechas'
import { diasDespues, duracionTramo, presentarEstado } from '../../../utils/checkin/itinerario'
import InsigniaEstado from '../base/InsigniaEstado.vue'

const props = defineProps<{
  tramo: TramoItinerario
  numero: number
  inicioViaje: string
}>()

const estado = computed(() => presentarEstado(props.tramo))

const puntos = computed(() =>
  [
    { nombre: 'Salida', aeropuerto: props.tramo.origen, fecha: props.tramo.salida },
    { nombre: 'Llegada', aeropuerto: props.tramo.destino, fecha: props.tramo.llegada },
  ].map((punto) => ({ ...punto, dias: diasDespues(props.inicioViaje, punto.fecha) })),
)
</script>

<template>
  <article class="tramo" :aria-label="`Tramo ${numero}, vuelo ${tramo.numeroVuelo}`">
    <p class="tramo__numero">
      <span class="tramo__etiqueta">Tramo</span>
      <span class="tramo__cifra">{{ numero }}</span>
    </p>

    <div class="tramo__horario">
      <div v-for="punto in puntos" :key="punto.nombre" class="tramo__punto">
        <p class="tramo__hora">
          <span class="tramo__oculto">{{ punto.nombre }}</span>
          <time :datetime="punto.fecha">{{ formatearHora(punto.fecha) }}</time>
          <span v-if="punto.dias > 0" class="tramo__dias">+{{ pluralizar(punto.dias, 'día', 'días') }}</span>
        </p>
        <p class="tramo__codigo">{{ punto.aeropuerto.codigo }}</p>
        <p class="tramo__ciudad">{{ punto.aeropuerto.ciudad }}</p>
      </div>

      <div class="tramo__vuelo">
        <p class="tramo__duracion">{{ tramo.numeroVuelo }} · {{ duracionTramo(tramo) }}</p>
        <span class="tramo__linea" aria-hidden="true" />
        <p v-if="tramo.aeronave" class="tramo__aeronave">{{ tramo.aeronave }}</p>
      </div>
    </div>

    <div class="tramo__estado">
      <InsigniaEstado :tono="estado.tono">{{ estado.etiqueta }}</InsigniaEstado>
      <p class="tramo__detalle">{{ estado.detalle }}</p>
    </div>
  </article>
</template>

<style scoped>
.tramo {
  display: flex;
  align-items: center;
  gap: 32px;
  padding: var(--relleno-tarjeta);
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-tarjeta);
  background: var(--color-superficie);
}

.tramo p {
  margin: 0;
}

.tramo__numero {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: center;
  gap: 2px;
  width: 80px;
}

.tramo__etiqueta {
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  text-transform: uppercase;
  color: var(--color-texto-tenue);
}

.tramo__cifra {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  color: var(--color-primario);
}

.tramo__horario {
  display: grid;
  flex: 1;
  grid-template-columns: 120px minmax(0, 1fr) 120px;
  gap: 24px;
  min-width: 0;
}

.tramo__punto {
  display: flex;
  flex-direction: column;
  gap: 2px;
  grid-row: 1;
}

.tramo__hora {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  white-space: nowrap;
  color: var(--color-navy);
}

.tramo__dias {
  margin-left: 4px;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-texto-secundario);
}

.tramo__codigo {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
}

.tramo__ciudad {
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.tramo__vuelo {
  display: flex;
  flex-direction: column;
  grid-row: 1;
  grid-column: 2;
  gap: 6px;
  padding-top: 18px;
  text-align: center;
}

.tramo__duracion {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.tramo__linea {
  height: 2px;
  background: var(--color-borde);
}

.tramo__aeronave {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-texto-tenue);
}

.tramo__estado {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: flex-end;
  gap: 8px;
  width: 240px;
  text-align: right;
}

.tramo__detalle {
  max-width: 230px;
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.tramo__oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 960px) {
  .tramo {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
    padding: 20px;
  }

  .tramo__numero {
    flex-direction: row;
    align-items: center;
    gap: 8px;
    width: auto;
  }

  .tramo__cifra {
    font-size: var(--font-size-lg);
    line-height: var(--line-height-tight);
  }

  .tramo__horario {
    flex: none;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 12px;
  }

  .tramo__hora {
    font-size: var(--font-size-xl);
  }

  .tramo__estado {
    align-items: flex-start;
    width: auto;
    text-align: left;
  }

  .tramo__detalle {
    max-width: none;
  }
}
</style>
