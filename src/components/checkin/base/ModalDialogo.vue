<script setup lang="ts">
import { onMounted, ref, useId, watch } from 'vue'


const props = withDefaults(
  defineProps<{
    abierto: boolean
    titulo: string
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
  <dialog ref="dialogo" class="modal-dialogo" :aria-labelledby="idTitulo" @cancel="alCancelar">
    <h2 :id="idTitulo" class="modal-dialogo__titulo">{{ titulo }}</h2>
    <slot />
  </dialog>
</template>

<style scoped>
.modal-dialogo {
  width: min(600px, calc(100vw - 32px));
  max-height: calc(100vh - 32px);
  padding: 32px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-tarjeta);
  background: var(--color-superficie);
  color: var(--color-texto);
  font-family: var(--font-family-base);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
  text-align: left;
}

.modal-dialogo[open] {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.modal-dialogo::backdrop {
  background: var(--color-bg-overlay);
}

.modal-dialogo__titulo {
  margin: 0;
  font-family: var(--font-family-base);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-navy);
}
</style>
