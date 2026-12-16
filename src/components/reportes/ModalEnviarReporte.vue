<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { ReporteResumen } from '../../types/reportes/reportes'

const props = withDefaults(
  defineProps<{
    abierto: boolean
    reporte: ReporteResumen | null
    enviando?: boolean
  }>(),
  {
    enviando: false,
  },
)

const emit = defineEmits<{
  cerrar: []
  confirmar: [correoDestino: string]
}>()

const correoDestino = ref('')
const errorCorreo = ref('')
const inputCorreo = ref<HTMLInputElement | null>(null)
const patronCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

watch(
  () => props.abierto,
  async (estaAbierto) => {
    if (estaAbierto) {
      correoDestino.value = ''
      errorCorreo.value = ''
      await nextTick()
      inputCorreo.value?.focus()
    }
  },
)

function manejarCerrar() {
  if (!props.enviando) {
    emit('cerrar')
  }
}

function manejarEnvio() {
  const correo = correoDestino.value.trim()
  if (!correo) {
    errorCorreo.value = 'Ingresa un correo electrónico de destino.'
    return
  }
  if (!patronCorreo.test(correo)) {
    errorCorreo.value = 'Ingresa un correo electrónico válido.'
    return
  }

  errorCorreo.value = ''
  emit('confirmar', correo)
}
</script>

<template>
  <div
    v-if="abierto && reporte"
    class="modal-fondo"
    role="presentation"
    @click.self="manejarCerrar"
    @keydown.esc="manejarCerrar"
  >
    <div
      class="modal-caja"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-enviar-titulo"
    >
      <div class="modal-caja__encabezado">
        <h2 id="modal-enviar-titulo" class="modal-caja__titulo">
          Enviar reporte #{{ reporte.codigo }}
        </h2>
        <p class="modal-caja__subtitulo">
          Fecha del reporte: {{ reporte.fecha }}
        </p>
      </div>

      <form class="modal-caja__formulario" novalidate @submit.prevent="manejarEnvio">
        <label class="modal-caja__etiqueta" for="correo-destino-reporte">
          Correo electrónico de destino
        </label>
        <input
          id="correo-destino-reporte"
          ref="inputCorreo"
          v-model="correoDestino"
          type="email"
          class="modal-caja__input"
          :class="{ 'modal-caja__input--error': Boolean(errorCorreo) }"
          placeholder="ejemplo@banduairlines.cl"
          :disabled="enviando"
          :aria-invalid="Boolean(errorCorreo)"
          @input="errorCorreo = ''"
        />
        <p v-if="errorCorreo" class="modal-caja__error" role="alert">
          {{ errorCorreo }}
        </p>

        <div class="modal-caja__acciones">
          <button
            type="button"
            class="modal-boton modal-boton--secundario"
            :disabled="enviando"
            @click="manejarCerrar"
          >
            Cancelar
          </button>
          <button
            type="submit"
            class="modal-boton modal-boton--primario"
            :disabled="enviando"
          >
            {{ enviando ? 'Enviando...' : 'Enviar reporte' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.modal-fondo {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgba(28, 28, 28, 0.45);
}

.modal-caja {
  width: 100%;
  max-width: 420px;
  padding: 1.5rem;
  border-radius: 10px;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.12);
  text-align: left;
  color: #1c1c1c;
}

.modal-caja__encabezado {
  margin-bottom: 1.15rem;
}

.modal-caja__titulo {
  margin: 0 0 0.25rem;
  font-size: 1.125rem;
  font-weight: 600;
  color: #1c1c1c;
}

.modal-caja__subtitulo {
  margin: 0;
  font-size: 0.85rem;
  color: #909090;
}

.modal-caja__formulario {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.modal-caja__etiqueta {
  font-size: 0.85rem;
  font-weight: 500;
  color: #1c1c1c;
}

.modal-caja__input {
  width: 100%;
  box-sizing: border-box;
  padding: 0.6rem 0.75rem;
  border: 1px solid #c7cdd6;
  border-radius: 6px;
  background: #ffffff;
  color: #1c1c1c;
  font: inherit;
  font-size: 0.9rem;
}

.modal-caja__input:focus {
  outline: none;
  border-color: #005ce6;
  box-shadow: 0 0 0 3px rgba(0, 92, 230, 0.16);
}

.modal-caja__input--error {
  border-color: #dc2626;
}

.modal-caja__error {
  margin: 0;
  font-size: 0.8rem;
  color: #dc2626;
}

.modal-caja__acciones {
  display: flex;
  justify-content: flex-end;
  gap: 0.65rem;
  margin-top: 0.9rem;
}

.modal-boton {
  height: 36px;
  padding: 0 1rem;
  border-radius: 6px;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, border-color 150ms ease;
}

.modal-boton:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.modal-boton--primario {
  background: #005ce6;
  border: 1px solid #005ce6;
  color: #ffffff;
}

.modal-boton--primario:hover:not(:disabled) {
  background: #00378a;
  border-color: #00378a;
}

.modal-boton--secundario {
  background: #ffffff;
  border: 1px solid #c7cdd6;
  color: #1c1c1c;
}

.modal-boton--secundario:hover:not(:disabled) {
  background: #f3f4f6;
}
</style>
