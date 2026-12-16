<script setup lang="ts">
import { sesionAdministracion } from '../../services/administracion/api'

defineProps<{
  label: string
  headers: string[]
  tableClass: string
  empty: boolean
  loading: boolean
  error: string
  emptyMessage: string
}>()
const emit = defineEmits<{ 'request-login': []; retry: [] }>()
</script>

<template>
  <section class="admin-card" :aria-label="label" :aria-busy="loading">
    <div class="admin-table-scroll">
      <table class="admin-table" :class="tableClass">
        <slot name="columns" />
        <thead><tr><th v-for="header in headers" :key="header" scope="col">{{ header }}</th></tr></thead>
        <tbody v-if="sesionAdministracion && !empty"><slot /></tbody>
      </table>
    </div>
    <div v-if="!sesionAdministracion || empty" class="admin-empty admin-list-status">
      <div v-if="!sesionAdministracion">
        Inicia sesión para consultar el listado.
        <button type="button" class="admin-text-button" @click="emit('request-login')">Iniciar sesión</button>
      </div>
      <span v-else-if="loading" role="status">Cargando…</span>
      <div v-else-if="error">
        <span role="alert">{{ error }}</span>
        <button type="button" class="admin-text-button" @click="emit('retry')">Reintentar</button>
      </div>
      <span v-else role="status">{{ emptyMessage }}</span>
    </div>
    <slot name="footer" />
  </section>
</template>
