<script setup lang="ts">
import { ref, watch } from 'vue'
import DialogoAdministracion from './DialogoAdministracion.vue'
import CampoAdministracion from './CampoAdministracion.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { obtenerAeronave, recordarAeronave, type Aeronave } from '../../services/administracion/aeronaves'
import { validarId } from '../../services/administracion/tarifas'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ dismiss: []; select: [aircraft: Aeronave] }>()
const id = ref<number | ''>('')
const target = ref<number>()
const failure = ref('')
const { data, loading, error } = usarDatosAdministracion(signal =>
  props.open && target.value ? obtenerAeronave(target.value, signal) : undefined,
)

watch(() => props.open, visible => {
  target.value = undefined
  failure.value = ''
  if (visible) id.value = ''
})
watch(data, aircraft => {
  if (!aircraft) return
  recordarAeronave(aircraft)
  emit('select', aircraft)
})
watch(error, message => {
  if (!message) return
  failure.value = message
  target.value = undefined
})

function submit() {
  const selected = validarId(id.value)
  if (!selected || loading.value) return
  failure.value = ''
  target.value = selected
}
</script>

<template>
  <DialogoAdministracion :open="open" title="Consultar aeronave" @dismiss="emit('dismiss')">
    <form class="admin-picker-form" @submit.prevent="submit">
      <CampoAdministracion label="ID de aeronave" kind="pair">
        <input v-model.number="id" type="number" min="1" step="1" :max="Number.MAX_SAFE_INTEGER" :disabled="loading" required>
      </CampoAdministracion>
      <p v-if="failure" class="admin-error" role="alert">{{ failure }}</p>
      <div class="admin-actions">
        <button type="button" class="admin-button" @click="emit('dismiss')">Cancelar</button>
        <button type="submit" class="admin-button primary" :disabled="loading">{{ loading ? 'Consultando…' : 'Consultar' }}</button>
      </div>
    </form>
  </DialogoAdministracion>
</template>
