<script setup lang="ts">
import success from '../assets/exito.svg'
import error from '../assets/error.svg'

defineProps<{ title: string; message?: string; tone?: 'error' }>()
const emit = defineEmits<{ dismiss: [] }>()
</script>

<template>
  <aside class="admin-toast" :role="tone === 'error' ? 'alert' : 'status'">
    <img :src="tone === 'error' ? error : success" alt="">
    <div><strong>{{ title }}</strong><p v-if="message">{{ message }}</p></div>
    <button type="button" aria-label="Cerrar notificación" @click="emit('dismiss')">×</button>
  </aside>
</template>
