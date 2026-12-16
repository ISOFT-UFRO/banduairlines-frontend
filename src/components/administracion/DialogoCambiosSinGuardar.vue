<script setup lang="ts">
import { shallowRef } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import DialogoAdministracion from './DialogoAdministracion.vue'

const props = defineProps<{ dirty: boolean; saving?: boolean }>()
const pending = shallowRef<(allow: boolean) => void>()

function confirmDiscard() {
  if (props.saving) return false
  if (!props.dirty) return true
  pending.value?.(false)
  return new Promise<boolean>(resolve => { pending.value = resolve })
}

function resolve(allow: boolean) {
  pending.value?.(allow)
  pending.value = undefined
}

onBeforeRouteLeave(confirmDiscard)
defineExpose({ confirmDiscard })
</script>

<template>
  <DialogoAdministracion :open="!!pending" title="Cambios sin guardar" warning @dismiss="resolve(false)">
    <p>Si sales ahora, perderás la información ingresada.</p>
    <div class="admin-actions">
      <button type="button" class="admin-button" autofocus @click="resolve(false)">Volver</button>
      <button type="button" class="admin-button danger" @click="resolve(true)">Salir sin guardar</button>
    </div>
  </DialogoAdministracion>
</template>
