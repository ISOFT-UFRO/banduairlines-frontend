<script setup lang="ts">
import { sesionAdministracion } from '../../services/administracion/api'

defineProps<{ loading?: boolean; error?: string }>()
const emit = defineEmits<{ 'request-login': []; retry: [] }>()
</script>

<template>
  <p v-if="!sesionAdministracion" class="admin-form-status">
    Inicia sesión para acceder a esta sección.
    <button type="button" class="admin-text-button" @click="emit('request-login')">Iniciar sesión</button>
  </p>
  <p v-else-if="loading" class="admin-form-status" role="status">Cargando datos…</p>
  <p v-else-if="error" class="admin-error" role="alert">
    {{ error }} <button type="button" class="admin-text-button" @click="emit('retry')">Reintentar</button>
  </p>
</template>
