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

// Formato de puntos: 1000 -> 1.000
const costoFormateado = computed(() => {
  return new Intl.NumberFormat('es-CL').format(
    props.beneficio.costoPuntos
  )
})

// Nombre visible del nivel exigido por el backend
const nombreNivel = computed(() => {
  const niveles: Record<NivelFidelizacion, string> = {
    BASICO: 'Básico',
    PLATA: 'Plata',
    ORO: 'Oro'
  }

  return niveles[props.beneficio.nivelRequerido]
})

// Traducción de los motivos que puede entregar la API
const mensajeBloqueo = computed(() => {
  const mensajes: Record<MotivoBloqueo, string> = {
    BENEFICIO_AGOTADO:
      'Este beneficio se encuentra agotado.',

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

      <span class="etiqueta">
        BANDUAIRLINES · CUENTAS
      </span>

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

          <strong>
            {{ nombreNivel }}
          </strong>
        </div>
      </div>

      <!-- Disponibilidad confirmada por el backend -->
      <p
        v-if="beneficio.disponible"
        class="disponible"
        role="status"
      >
        Beneficio disponible
      </p>

      <!-- Bloqueo confirmado por el backend -->
      <div
        v-else
        class="bloqueo"
        role="status"
      >
        {{ mensajeBloqueo }}
      </div>
    </div>

    <!-- El canje se gestiona en un flujo separado del catálogo. -->
    <button
      type="button"
      class="boton-canje"
      disabled
      :title="
        beneficio.disponible
          ? 'El canje se realiza desde su flujo correspondiente.'
          : mensajeBloqueo
      "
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
  border-radius: 11px;
  background: #ffffff;
  color: #082a50;
  font-family: Arial, Helvetica, sans-serif;
}

.contenido {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.etiqueta {
  color: #0062e6;
  font-size: 10px;
  font-weight: 700;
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

.disponible {
  margin: 0;
  color: #18613c;
  font-size: 13px;
  font-weight: 600;
}

.bloqueo {
  padding: 12px;
  border-radius: 6px;
  background: #b4cdf5;
  color: #082a50;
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
}

.boton-canje:disabled {
  opacity: 0.6;
  cursor: not-allowed;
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
