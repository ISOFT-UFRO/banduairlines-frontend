<script setup lang="ts">
import { ref, watch } from 'vue'
import DialogoAdministracion from './DialogoAdministracion.vue'
import { mensajeError } from '../../services/administracion/api'

const props = defineProps<{ open: boolean; title: string; remove: () => Promise<void> }>()
const emit = defineEmits<{ dismiss: []; removed: [] }>()
const busy = ref(false)
const error = ref('')

watch(() => props.open, () => { error.value = '' })

async function confirm() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await props.remove()
    emit('removed')
  } catch (cause) {
    error.value = mensajeError(cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <DialogoAdministracion :open="open" :title="title" warning :busy="busy" @dismiss="emit('dismiss')">
    <slot />
    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <div class="admin-actions">
      <button type="button" class="admin-button" autofocus :disabled="busy" @click="emit('dismiss')">Cancelar</button>
      <button type="button" class="admin-button danger" :disabled="busy" @click="confirm">{{ busy ? 'Eliminando…' : 'Eliminar' }}</button>
    </div>
  </DialogoAdministracion>
</template>
