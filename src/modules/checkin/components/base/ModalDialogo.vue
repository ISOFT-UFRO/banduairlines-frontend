<script setup lang="ts">
import { onMounted, ref, useId, watch } from 'vue'

/**
 * Modal sobre <dialog> nativo: el navegador atrapa el foco, bloquea el fondo
 * y lo devuelve al botón que lo abrió al cerrar.
 */
const props = withDefaults(
  defineProps<{
    abierto: boolean
    titulo: string
    /** Mientras es true, Esc no cierra (p. ej. durante una petición). */
    bloqueado?: boolean
  }>(),
  {
    bloqueado: false,
  },
)

const emit = defineEmits<{
  cerrar: []
}>()

const dialogo = ref<HTMLDialogElement | null>(null)
const idTitulo = useId()

function sincronizar(abierto: boolean) {
  const elemento = dialogo.value
  if (!elemento) return
  if (abierto && !elemento.open) elemento.showModal()
  if (!abierto && elemento.open) elemento.close()
}

onMounted(() => sincronizar(props.abierto))
watch(() => props.abierto, sincronizar)

function alCancelar(evento: Event) {
  evento.preventDefault()
  if (!props.bloqueado) emit('cerrar')
}
</script>

<template>
  <dialog ref="dialogo" class="modal" :aria-labelledby="idTitulo" @cancel="alCancelar">
    <h2 :id="idTitulo" class="modal__titulo">{{ titulo }}</h2>
    <slot />
  </dialog>
</template>

<style scoped>
.modal {
  width: min(600px, calc(100vw - 32px));
  max-height: calc(100vh - 32px);
  padding: 32px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-tarjeta);
  background: var(--color-superficie);
  color: var(--color-texto);
  font-family: var(--fuente);
  font-size: 14px;
  line-height: 20px;
  text-align: left;
}

.modal[open] {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.modal::backdrop {
  background: rgba(11, 37, 69, 0.55);
}

.modal__titulo {
  margin: 0;
  font-family: var(--fuente);
  font-size: 24px;
  font-weight: 700;
  line-height: 34px;
  letter-spacing: normal;
  color: var(--color-navy);
}
</style>
