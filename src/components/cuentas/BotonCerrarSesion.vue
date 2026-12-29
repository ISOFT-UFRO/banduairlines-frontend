<script setup lang="ts">
import { useRouter } from 'vue-router'
import { cerrarSesion, cerrandoSesion } from '../../services/cuentas/inicioSesionService'
import { inicioSesion } from '../../services/cuentas/navegacionCuentas'

const router = useRouter()

async function salir() {
  try {
    await cerrarSesion()
  } catch {
    // El servicio informa en RF2 si solo pudo cerrar la sesión local.
  }
  await router.replace(inicioSesion)
}
</script>

<template>
  <button type="button" :disabled="cerrandoSesion" @click="salir">
    {{ cerrandoSesion ? 'Cerrando…' : 'Cerrar sesión' }}
  </button>
</template>

<style scoped>
button { padding: 7px 14px; min-height: 40px; color: var(--color-primary); background: var(--color-bg-surface); border: 1px solid var(--color-primary); border-radius: 8px; }
button:hover:enabled { background: var(--color-primary-soft); }
</style>
