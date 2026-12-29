<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Beneficio } from '../../types/cuentas/beneficio'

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
  background: var(--color-bg-muted);
  font-family: var(--font-family-base);
}

.confirmacion-tarjeta {
  width: 100%;
  max-width: 355px;
  padding: 30px;
  box-sizing: border-box;
  border-radius: 11px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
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

.descripcion {
  margin: 0 0 8px;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.descripcion-adicional {
  margin: 0 0 15px;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.resumen {
  margin: 16px 0 12px;
  padding: 12px;
  border-radius: 6px;
  background: var(--color-info-bg);
}

.resumen p {
  margin: 0 0 5px;
  color: var(--color-text-primary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.resumen p:last-child {
  margin-bottom: 0;
}

.resumen strong {
  font-weight: var(--font-weight-semibold);
}

.resumen .nota {
  margin-top: 10px;
  font-size: var(--font-size-2xs);
}

.restriccion {
  margin: 12px 0;
  color: var(--color-danger);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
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
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.boton-confirmar {
  border: none;
  background: var(--color-primary);
  color: var(--color-text-inverse);
}

.boton-confirmar:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.boton-cancelar {
  border: 1px solid var(--color-primary);
  background: var(--color-bg-surface);
  color: var(--color-primary);
}

.boton-cancelar:hover:not(:disabled) {
  background: var(--color-primary-soft);
}

.acciones button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.acciones button:focus-visible {
  outline: 2px solid var(--color-border-focus);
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
