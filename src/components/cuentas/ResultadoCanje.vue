<script setup lang="ts">
import { computed } from 'vue'
import ListaMovimientosPuntos from '../../views/cuentas/ListaMovimientosPuntos.vue'

import type {
  ActualizacionFidelizacion
} from '../../services/cuentas/actualizacionFidelizacionService'

import type {
  CodigoRechazoCanje,
  EstadoCanje,
  RespuestaCanje
} from '../../types/cuentas/canje'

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
  puedeReintentar?: boolean
  actualizacion?: ActualizacionFidelizacion | null
  actualizando?: boolean
}>(), {
  resultado: null,
  codigoRechazo: null,
  mensaje: null,
  nombreBeneficio: null,
  puedeReintentar: false,
  actualizacion: null,
  actualizando: false
})

const emit = defineEmits<{
  volver: []
  reintentar: []
  verHistorial: []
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
  props.estado === 'exito' &&
  props.resultado !== null
)

const canjeRechazado = computed(() =>
  props.estado === 'rechazado'
)

const movimientosRecientes = computed(() =>
  props.actualizacion?.historial?.contenido.slice(0, 5) ?? []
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

  return props.mensaje?.trim() ||
    'No fue posible confirmar el resultado de la operación. Revisa tu historial antes de iniciar otro canje.'
})

const tituloActualizacion = computed(() => {
  if (props.actualizando) {
    return 'Actualizando saldo e historial'
  }

  if (!props.actualizacion) {
    return 'Actualización pendiente'
  }

  const resumenActualizado =
    props.actualizacion.resumen !== null
  const historialActualizado =
    props.actualizacion.historial !== null

  if (resumenActualizado && historialActualizado) {
    return 'Actualización completa'
  }

  if (resumenActualizado || historialActualizado) {
    return 'Actualización parcial'
  }

  return 'No se pudieron actualizar el saldo ni el historial'
})

function formatearPuntos(cantidad: number): string {
  return formateador.format(cantidad)
}
</script>

<template>
  <main class="resultado-contenedor">
    <section
      class="resultado-tarjeta"
      :class="{ 'con-historial': canjeConfirmado }"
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

      <section
        v-if="canjeConfirmado"
        class="actualizacion"
        aria-labelledby="titulo-actualizacion"
      >
        <h2 id="titulo-actualizacion">
          {{ tituloActualizacion }}
        </h2>

        <p
          v-if="actualizando"
          class="estado-consulta"
          role="status"
        >
          Consultando los datos actualizados
          de tu cuenta...
        </p>

        <template v-else-if="actualizacion">
          <p
            v-if="actualizacion.resumen"
            class="saldo-actualizado"
          >
            Saldo actual de tu cuenta:

            <strong>
              {{
                formatearPuntos(
                  actualizacion.resumen.puntosDisponibles
                )
              }}
              puntos
            </strong>
          </p>

          <p
            v-else
            class="error-actualizacion"
            role="alert"
          >
            {{
              actualizacion.errorResumen ||
              'No fue posible consultar tu saldo actualizado.'
            }}
          </p>

          <h3>Movimientos recientes</h3>

          <ListaMovimientosPuntos
            v-if="actualizacion.historial"
            :movimientos="movimientosRecientes"
            mensaje-vacio="No hay movimientos recientes."
          />

          <p
            v-else
            class="error-actualizacion"
            role="alert"
          >
            {{
              actualizacion.errorHistorial ||
              'No fue posible consultar tu historial actualizado.'
            }}
          </p>
        </template>

        <p
          v-else
          class="estado-consulta"
          role="status"
        >
          La actualización aún no está disponible.
          Puedes consultar tu historial en Mi cuenta.
        </p>
      </section>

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
        No inicies otro canje con una clave diferente
        mientras desconozcas el resultado de este.
      </p>

      <div class="acciones">
        <button
          v-if="estado === 'error' && puedeReintentar"
          type="button"
          class="boton-reintentar"
          @click="emit('reintentar')"
        >
          Reintentar el mismo canje
        </button>

        <button
          v-if="canjeConfirmado"
          type="button"
          class="boton-historial"
          @click="emit('verHistorial')"
        >
          Ir a mi cuenta e historial
        </button>

        <button
          type="button"
          class="boton-volver"
          @click="emit('volver')"
        >
          Volver a beneficios
        </button>
      </div>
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
  background: var(--color-bg-muted);
  font-family: var(--font-family-base);
}

.resultado-tarjeta {
  width: 100%;
  max-width: 355px;
  padding: 30px;
  box-sizing: border-box;
  border-radius: 11px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
}

.resultado-tarjeta.con-historial {
  max-width: 490px;
}

.etiqueta {
  display: block;
  margin-bottom: 15px;
  color: var(--color-primary);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
}

h1 {
  margin: 0 0 12px;
  color: var(--color-text-primary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.nombre-beneficio {
  margin: 0 0 8px;
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.descripcion {
  margin: 0 0 16px;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.resumen {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  margin: 16px 0;
  border-radius: 6px;
  background: var(--color-info-bg);
}

.fila {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--color-text-primary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.fila strong {
  font-weight: var(--font-weight-bold);
  text-align: right;
}

.actualizacion {
  margin: 18px 0;
  padding: 14px;
  border: 1px solid var(--color-info-border);
  border-radius: 6px;
  background: var(--color-primary-soft);
}

.actualizacion h2 {
  margin: 0 0 12px;
  color: var(--color-text-primary);
  font-size: var(--font-size-md);
}

.actualizacion h3 {
  margin: 16px 0 8px;
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.saldo-actualizado {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.estado-consulta,
.error-actualizacion {
  margin: 0;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.error-actualizacion {
  color: var(--color-danger);
}

.nota {
  margin: 12px 0 16px;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.acciones {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.boton-volver,
.boton-reintentar,
.boton-historial {
  width: 100%;
  min-height: 44px;
  padding: 10px 14px;
  border-radius: 6px;
  font-family: inherit;
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.boton-volver {
  border: 0;
  background: var(--color-primary);
  color: var(--color-text-inverse);
}

.boton-reintentar,
.boton-historial {
  border: 1px solid var(--color-primary);
  background: var(--color-bg-surface);
  color: var(--color-primary);
}

.boton-volver:hover {
  background: var(--color-primary-hover);
}

.boton-reintentar:hover,
.boton-historial:hover {
  background: var(--color-primary-soft);
}

button:focus-visible {
  outline: 2px solid var(--color-border-focus);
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
