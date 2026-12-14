<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Beneficio } from '../types/beneficio'

const props = withDefaults(defineProps<{
  beneficio: Beneficio
  saldoPuntos?: number | null
  procesando?: boolean
}>(), {
  saldoPuntos: null,
  procesando: false
})

const emit = defineEmits<{
  confirmar: []
  cancelar: []
}>()

const dialogo = ref<HTMLElement | null>(null)

onMounted(() => {
  dialogo.value?.focus()
})

const formateador = new Intl.NumberFormat('es-CL')

const costoFormateado = computed(() =>
  formateador.format(props.beneficio.costoPuntos)
)

const saldoFormateado = computed(() =>
  props.saldoPuntos === null
    ? 'No disponible'
    : `${formateador.format(props.saldoPuntos)} puntos`
)

const puedeConfirmar = computed(() =>
  props.beneficio.disponible &&
  !props.procesando &&
  props.saldoPuntos !== null &&
  props.saldoPuntos >= props.beneficio.costoPuntos
)

const mensajeRestriccion = computed(() => {
  if (!props.beneficio.disponible) {
    return 'Este beneficio no está disponible para canje.'
  }

  if (props.saldoPuntos === null) {
    return 'No fue posible consultar el saldo de puntos.'
  }

  if (props.saldoPuntos < props.beneficio.costoPuntos) {
    return 'No tienes suficientes puntos para este canje.'
  }

  return ''
})

function mantenerFoco(event: KeyboardEvent) {
  const contenedor = dialogo.value
  if (!contenedor) return

  const botones = Array.from(
    contenedor.querySelectorAll<HTMLButtonElement>(
      'button:not(:disabled)'
    )
  )
  const primero = botones[0]
  const ultimo = botones[botones.length - 1]

  if (!primero || !ultimo) return

  if (
    event.shiftKey &&
    (
      document.activeElement === primero ||
      document.activeElement === contenedor
    )
  ) {
    event.preventDefault()
    ultimo.focus()
    return
  }

  if (!event.shiftKey && document.activeElement === ultimo) {
    event.preventDefault()
    primero.focus()
  }
}

function confirmarCanje() {
  if (!puedeConfirmar.value) return
  emit('confirmar')
}

function cancelarCanje() {
  if (props.procesando) return
  emit('cancelar')
}
</script>

<template>
  <div class="confirmacion-contenedor">
    <section
      class="confirmacion-tarjeta"
      ref="dialogo"
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-confirmacion"
      aria-describedby="descripcion-confirmacion"
      @keydown.esc="cancelarCanje"
      @keydown.tab="mantenerFoco"
    >
      <span class="etiqueta">
        BANDUAIRLINES
      </span>

      <h1 id="titulo-confirmacion">
        Confirma tu canje
      </h1>

      <p
        id="descripcion-confirmacion"
        class="descripcion"
      >
        {{ beneficio.nombre }}
      </p>

      <p
        v-if="beneficio.descripcion"
        class="descripcion-adicional"
      >
        {{ beneficio.descripcion }}
      </p>

      <div class="resumen">
        <p>
          <strong>Costo:</strong>
          {{ costoFormateado }} puntos
        </p>

        <p>
          <strong>Saldo actual:</strong>
          {{ saldoFormateado }}
        </p>

        <p class="nota">
          El saldo definitivo se actualizará
          cuando el servidor confirme el canje.
        </p>
      </div>

      <p
        v-if="mensajeRestriccion"
        class="restriccion"
        role="alert"
      >
        {{ mensajeRestriccion }}
      </p>

      <div class="acciones">
        <button
          type="button"
          class="boton-confirmar"
          :disabled="!puedeConfirmar"
          @click="confirmarCanje"
        >
          {{
            procesando
              ? 'Procesando canje...'
              : 'Confirmar canje'
          }}
        </button>

        <button
          type="button"
          class="boton-cancelar"
          :disabled="procesando"
          @click="cancelarCanje"
        >
          Cancelar
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.confirmacion-contenedor {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-height: calc(100vh - 56px);
  box-sizing: border-box;
  padding: 50px 20px;
  background: #d9d9d9;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.confirmacion-tarjeta {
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

.descripcion {
  margin: 0 0 8px;
  color: #303030;
  font-size: 13px;
  line-height: 1.5;
}

.descripcion-adicional {
  margin: 0 0 15px;
  color: #444444;
  font-size: 12px;
  line-height: 1.5;
}

.resumen {
  margin: 16px 0 12px;
  padding: 12px;
  border-radius: 6px;
  background: #b4cdf5;
}

.resumen p {
  margin: 0 0 5px;
  color: #082a50;
  font-size: 12px;
  line-height: 1.4;
}

.resumen p:last-child {
  margin-bottom: 0;
}

.resumen strong {
  font-weight: 600;
}

.resumen .nota {
  margin-top: 10px;
  font-size: 11px;
}

.restriccion {
  margin: 12px 0;
  color: #a12626;
  font-size: 12px;
  line-height: 1.5;
}

.acciones {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 14px;
}

.acciones button {
  width: 100%;
  min-height: 44px;
  padding: 9px 14px;
  border-radius: 6px;
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.boton-confirmar {
  border: none;
  background: #0062e6;
  color: #ffffff;
}

.boton-confirmar:hover:not(:disabled) {
  background: #0052c6;
}

.boton-cancelar {
  border: 1px solid #0062e6;
  background: #ffffff;
  color: #0062c9;
}

.boton-cancelar:hover:not(:disabled) {
  background: #edf4ff;
}

.acciones button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.acciones button:focus-visible {
  outline: 2px solid #082a50;
  outline-offset: 3px;
}

@media (max-width: 480px) {
  .confirmacion-contenedor {
    padding: 24px 16px;
  }

  .confirmacion-tarjeta {
    padding: 24px;
  }
}
</style>
