<script setup lang="ts">
import { watchEffect } from 'vue'

const props = defineProps<{ title: string; message?: string; tone?: 'error' }>()
const emit = defineEmits<{ dismiss: [] }>()
const success = new URL('../../assets/administracion/exito.svg', import.meta.url).href
const error = new URL('../../assets/administracion/error.svg', import.meta.url).href

watchEffect(onCleanup => {
  if (props.tone === 'error') return
  void [props.title, props.message]
  const espera = setTimeout(() => emit('dismiss'), 4000)
  onCleanup(() => clearTimeout(espera))
})
</script>

<template>
  <aside class="admin-toast" :role="tone === 'error' ? 'alert' : 'status'">
    <img :src="tone === 'error' ? error : success" alt="">
    <div><strong>{{ title }}</strong><p v-if="message">{{ message }}</p></div>
    <button type="button" aria-label="Cerrar notificación" @click="emit('dismiss')">×</button>
  </aside>
</template>
