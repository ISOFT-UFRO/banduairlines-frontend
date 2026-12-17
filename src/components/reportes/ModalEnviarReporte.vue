<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { ReporteResumen } from '../../types/reportes/reportes'
import '../../styles/reportes.css'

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
