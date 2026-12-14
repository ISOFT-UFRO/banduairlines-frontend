<script setup lang="ts">
import { computed } from 'vue'

import type {
  CodigoRechazoCanje,
  EstadoCanje,
  RespuestaCanje
} from '../types/canje'

type EstadoResultado = Extract<
  EstadoCanje,
  'exito' | 'rechazado' | 'error'
>

const props = withDefaults(defineProps<{
  estado: EstadoResultado
  resultado?: RespuestaCanje | null
  codigoRechazo?: CodigoRechazoCanje | null
  mensaje?: string | null
  nombreBeneficio?: string | null
}>(), {
  resultado: null,
  codigoRechazo: null,
  mensaje: null,
  nombreBeneficio: null
})

const emit = defineEmits<{
  volver: []
}>()

const formateador = new Intl.NumberFormat('es-CL')

const mensajesRechazo: Record<CodigoRechazoCanje, string> = {
  BENEFICIO_AGOTADO:
    'Este beneficio se encuentra agotado o no está habilitado.',

  BENEFICIO_NO_ENCONTRADO:
    'El beneficio seleccionado no existe.',

  NIVEL_INSUFICIENTE:
    'Tu nivel actual no permite canjear este beneficio.',

  PUNTOS_INSUFICIENTES:
    'No tienes suficientes puntos para realizar este canje.',

  CANJE_DUPLICADO:
    'La clave de esta solicitud ya fue utilizada para otro beneficio.',

  CUENTA_NO_ENCONTRADA:
    'No se pudo encontrar tu cuenta de pasajero.',

  MILLAS_NO_DISPONIBLES:
    'El servicio de millas no está disponible.',

  MOVIMIENTOS_NO_DISPONIBLES:
    'El servicio de movimientos no está disponible.'
}

const canjeConfirmado = computed(() =>
  props.estado === 'exito' && props.resultado !== null
)

const canjeRechazado = computed(() =>
  props.estado === 'rechazado'
)

const titulo = computed(() => {
  if (canjeConfirmado.value) {
    return 'Canje realizado'
  }

  if (canjeRechazado.value) {
    return 'Canje no realizado'
  }

  return 'No pudimos confirmar el canje'
})

const descripcion = computed(() => {
  if (canjeConfirmado.value) {
    return 'Tu canje de puntos fue confirmado correctamente.'
  }

  if (canjeRechazado.value) {
    if (props.codigoRechazo) {
      return mensajesRechazo[props.codigoRechazo]
    }

    return props.mensaje?.trim() ||
      'El servidor rechazó la solicitud de canje.'
  }

  return 'No fue posible confirmar el resultado de la operación. Revisa tu historial antes de intentar otro canje.'
})

function formatearPuntos(cantidad: number): string {
  return formateador.format(cantidad)
}
</script>

<template>
  <main class="resultado-contenedor">
    <section
      class="resultado-tarjeta"
      :role="canjeConfirmado ? 'status' : 'alert'"
      aria-labelledby="titulo-resultado"
    >
      <span class="etiqueta">
        BANDUAIRLINES
      </span>

      <h1 id="titulo-resultado">
        {{ titulo }}
      </h1>

      <p
        v-if="nombreBeneficio"
        class="nombre-beneficio"
      >
        {{ nombreBeneficio }}
      </p>

      <p class="descripcion">
        {{ descripcion }}
      </p>

      <div
        v-if="canjeConfirmado && resultado"
        class="resumen"
      >
        <div class="fila">
          <span>Número de canje</span>
          <strong>{{ resultado.idCanje }}</strong>
        </div>

        <div class="fila">
          <span>Saldo anterior</span>
          <strong>
            {{ formatearPuntos(resultado.saldoAnterior) }}
            puntos
          </strong>
        </div>

        <div class="fila">
          <span>Puntos descontados</span>
          <strong>
            {{ formatearPuntos(resultado.puntosDescontados) }}
            puntos
          </strong>
        </div>

        <div class="fila">
          <span>Saldo confirmado</span>
          <strong>
            {{ formatearPuntos(resultado.saldoActual) }}
            puntos
          </strong>
        </div>
      </div>

      <p
        v-if="canjeConfirmado"
        class="nota"
      >
        El canje no modifica tus millas acumuladas
        ni tu nivel de fidelización.
      </p>

      <p
        v-else-if="!canjeRechazado"
        class="nota"
      >
        No realices otra solicitud con una clave
        diferente sin comprobar primero el resultado.
      </p>

      <button
        type="button"
        class="boton-volver"
        @click="emit('volver')"
      >
        Volver a beneficios
      </button>
    </section>
  </main>
</template>

<style scoped>
.resultado-contenedor {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: calc(100vh - 56px);
  padding: 50px 20px;
  box-sizing: border-box;
  background: #d9d9d9;
  font-family: Arial, Helvetica, sans-serif;
}

.resultado-tarjeta {
  width: 100%;
  max-width: 355px;
  padding: 30px;
  box-sizing: border-box;
  border-radius: 11px;
  background: #ffffff;
  color: #082a50;
}

.etiqueta {
  display: block;
  margin-bottom: 15px;
  color: #0062c9;
  font-size: 10px;
  font-weight: 700;
}

h1 {
  margin: 0 0 12px;
  color: #082a50;
  font-size: 23px;
  font-weight: 700;
  line-height: 1.25;
}

.nombre-beneficio {
  margin: 0 0 8px;
  color: #082a50;
  font-size: 14px;
  font-weight: 600;
}

.descripcion {
  margin: 0 0 16px;
  color: #303030;
  font-size: 13px;
  line-height: 1.5;
}

.resumen {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  margin: 16px 0;
  border-radius: 6px;
  background: #b4cdf5;
}

.fila {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: #082a50;
  font-size: 12px;
  line-height: 1.4;
}

.fila strong {
  font-weight: 700;
  text-align: right;
}

.nota {
  margin: 12px 0 16px;
  color: #444444;
  font-size: 12px;
  line-height: 1.5;
}

.boton-volver {
  width: 100%;
  min-height: 36px;
  padding: 10px 14px;
  border: 0;
  border-radius: 6px;
  background: #0062e6;
  color: #ffffff;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.boton-volver:hover {
  background: #0052c6;
}

.boton-volver:focus-visible {
  outline: 2px solid #082a50;
  outline-offset: 3px;
}

@media (max-width: 480px) {
  .resultado-contenedor {
    padding: 24px 16px;
  }

  .resultado-tarjeta {
    padding: 24px;
  }
}
</style>