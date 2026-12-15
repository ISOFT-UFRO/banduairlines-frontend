<script setup lang="ts">
import { useId, useTemplateRef, watch } from 'vue'
import confirmation from '../../assets/administracion/confirmacion-dialogo.svg'
import warning from '../../assets/administracion/advertencia.svg'

const props = defineProps<{ open: boolean; title: string; warning?: boolean; busy?: boolean }>()
const emit = defineEmits<{ dismiss: [] }>()
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const titleId = useId()
let pressedBackdrop = false

watch([dialog, () => props.open], ([element, open]) => {
  if (open && element && !element.open) element.showModal()
  if (!open && element?.open) element.close()
}, { flush: 'post' })

function rememberPointer(event: PointerEvent) {
  pressedBackdrop = event.target === dialog.value
}

function dismissBackdrop() {
  if (pressedBackdrop && !props.busy) emit('dismiss')
  pressedBackdrop = false
}
</script>

<template>
  <dialog
    ref="dialog"
    class="admin-dialog"
    :aria-labelledby="titleId"
    @cancel.prevent="!busy && emit('dismiss')"
    @pointerdown="rememberPointer"
    @click.self="dismissBackdrop"
  >
    <div class="admin-dialog-content">
      <div class="admin-dialog-heading">
        <img :src="props.warning ? warning : confirmation" alt="">
        <h2 :id="titleId">{{ title }}</h2>
        <button type="button" class="admin-dialog-close" aria-label="Cerrar" :disabled="busy" @click="emit('dismiss')">×</button>
      </div>
      <slot />
    </div>
  </dialog>
</template>
