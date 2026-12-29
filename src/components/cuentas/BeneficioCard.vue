<script setup lang="ts">
import { computed } from 'vue'
import type {
  Beneficio,
  MotivoBloqueo,
  NivelFidelizacion
} from '../../types/cuentas/beneficio'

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
  props.beneficio.disponible
    ? 'Disponible'
    : 'No disponible'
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
            :class="beneficio.disponible ? 'disponible' : 'no-disponible'"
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
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
  box-shadow: var(--shadow-md);
}

.contenido {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.nombre {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.descripcion {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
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
  border-top: 1px solid var(--color-border);
  font-size: var(--font-size-xs);
}

.detalle strong {
  color: var(--color-text-primary);
  text-align: right;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.detalle strong.disponible {
  color: var(--color-success);
}

.detalle strong.no-disponible {
  color: var(--color-danger);
}

.cumple-requisitos {
  margin: 0;
  color: var(--color-success);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
}

.bloqueo {
  padding: 12px;
  border-left: 3px solid var(--color-warning-accent);
  border-radius: 4px;
  background: var(--color-warning-bg);
  color: var(--color-warning);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.boton-canje {
  display: block;
  width: 100%;
  min-height: 44px;
  padding: 12px 16px;
  border: none;
  border-radius: 6px;
  background: var(--color-primary);
  color: var(--color-text-inverse);
  font-family: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
}

.boton-canje:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.boton-canje:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.boton-canje:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 3px;
}

@media (max-width: 600px) {
  .beneficio-card {
    min-height: auto;
    padding: 20px;
  }

  .nombre {
    font-size: var(--font-size-lg);
  }
}
</style>
