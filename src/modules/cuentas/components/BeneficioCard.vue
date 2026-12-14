<script setup lang="ts">
import { computed } from 'vue'
import type {
  Beneficio,
  MotivoBloqueo,
  NivelFidelizacion
} from '../types/beneficio'

const props = defineProps<{
  beneficio: Beneficio
}>()

const emit = defineEmits<{
  seleccionar: [beneficio: Beneficio]
}>()

const costoFormateado = computed(() =>
  new Intl.NumberFormat('es-CL').format(
    props.beneficio.costoPuntos
  )
)

const nombreNivel = computed(() => {
  const niveles: Record<NivelFidelizacion, string> = {
    BASICO: 'Básico',
    PLATA: 'Plata',
    ORO: 'Oro'
  }

  return niveles[props.beneficio.nivelRequerido]
})

// La API no entrega una cantidad de unidades ni distingue un beneficio
// deshabilitado de uno que agotó su stock.
const estadoDisponibilidad = computed(() =>
  props.beneficio.motivoBloqueo === 'BENEFICIO_AGOTADO'
    ? 'No disponible'
    : 'Disponible'
)

// Traducción de los motivos que puede entregar la API
const mensajeBloqueo = computed(() => {
  const mensajes: Record<MotivoBloqueo, string> = {
    BENEFICIO_AGOTADO:
      'Este beneficio está deshabilitado o no tiene stock.',

    NIVEL_INSUFICIENTE:
      'Tu nivel actual no cumple los requisitos para este beneficio.',
    PUNTOS_INSUFICIENTES:
      'No tienes suficientes puntos para canjear este beneficio.'
  }

  if (props.beneficio.motivoBloqueo === null) {
    return 'Este beneficio no está disponible actualmente.'
  }

  return mensajes[props.beneficio.motivoBloqueo]
})
</script>

<template>
  <article class="beneficio-card">
    <div class="contenido">
      <h2 class="nombre">
        {{ beneficio.nombre }}
      </h2>

      <p
        v-if="beneficio.descripcion"
        class="descripcion"
      >
        {{ beneficio.descripcion }}
      </p>

      <div class="detalles">
        <div class="detalle">
          <span>Costo del beneficio</span>
          <strong>
            {{ costoFormateado }} puntos
          </strong>
        </div>

        <div class="detalle">
          <span>Nivel requerido</span>
          <strong>{{ nombreNivel }}</strong>
        </div>

        <div class="detalle">
          <span>Disponibilidad</span>

          <strong
            :class="beneficio.motivoBloqueo === 'BENEFICIO_AGOTADO' ? 'no-disponible' : 'disponible'"
          >
            {{ estadoDisponibilidad }}
          </strong>
        </div>
      </div>

      <!-- Disponibilidad confirmada por el backend -->
      <p v-if="beneficio.disponible" class="cumple-requisitos" role="status">
        Cumples los requisitos informados por el servidor.
      </p>

      <div
        v-else
        class="bloqueo"
        role="status"
      >
        {{ mensajeBloqueo }}
      </div>
    </div>

    <button
      type="button"
      class="boton-canje"
      :disabled="!beneficio.disponible"
      :title="
        beneficio.disponible
          ? 'Seleccionar beneficio para canjear'
          : mensajeBloqueo
      "
      @click="emit('seleccionar', beneficio)"
    >
      {{
        beneficio.disponible
          ? 'Canjear beneficio'
          : 'No disponible'
      }}
    </button>
  </article>
</template>

<style scoped>
.beneficio-card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 22px;
  width: 100%;
  min-height: 310px;
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
  color: #082a50;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  box-shadow: 0 5px 18px rgb(8 42 80 / 6%);
}

.contenido {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.nombre {
  margin: 0;
  color: #082a50;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.25;
}

.descripcion {
  margin: 0;
  color: #333333;
  font-size: 13px;
  line-height: 1.5;
}

.detalles {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 8px;
}

.detalle {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid #e5e5e5;
  font-size: 13px;
}

.detalle strong {
  color: #082a50;
  text-align: right;
  font-size: 14px;
  font-weight: 700;
}

.detalle strong.disponible {
  color: #18613c;
}

.detalle strong.no-disponible {
  color: #9f2937;
}

.cumple-requisitos {
  margin: 0;
  color: #18613c;
  font-size: 13px;
  font-weight: 600;
}

.bloqueo {
  padding: 12px;
  border-left: 3px solid #c88416;
  border-radius: 4px;
  background: #fff7e6;
  color: #634b13;
  font-size: 13px;
  line-height: 1.5;
}

.boton-canje {
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 12px 16px;
  border: none;
  border-radius: 6px;
  background: #0062e6;
  color: #ffffff;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}

.boton-canje:hover:not(:disabled) {
  background: #0052c6;
}

.boton-canje:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.boton-canje:focus-visible {
  outline: 2px solid #082a50;
  outline-offset: 3px;
}

@media (max-width: 600px) {
  .beneficio-card {
    min-height: auto;
    padding: 20px;
  }

  .nombre {
    font-size: 20px;
  }
}
</style>