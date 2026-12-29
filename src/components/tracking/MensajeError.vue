<script setup lang="ts">
import { computed, inject } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import { obtenerToken, solicitarInicioSesion } from '../../composables/tracking/sesion'
import type { ApiError } from '../../types/tracking/tracking'

const props = defineProps<{ error: ApiError | null; textoSinSesion?: string }>()
const router = inject(routerKey, null)
const route = inject(routeLocationKey, null)

function irAIniciarSesion() {
  solicitarInicioSesion()
  if (router) {
    const redirect = route?.fullPath
    void router.push(redirect ? { path: '/cuentas/inicio-sesion', query: { redirect } } : '/cuentas/inicio-sesion')
  }
}

const texto = computed(() => {
  const e = props.error
  if (!e) return ''
  switch (e.status) {
    case 0:
      return 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
    case 401:
      if (obtenerToken()) return 'Tu sesión expiró. Vuelve a iniciar sesión.'
      // La especificación declara pública la consulta (CU-01, CU-02), pero el backend exige sesión.
      return (
        props.textoSinSesion ??
        'La consulta sin cuenta todavía no está habilitada en el servidor. Inicia sesión para ver el estado de tu vuelo.'
      )
    case 403:
      return 'Tu cuenta no tiene permiso para ver esta información.'
    case 400:
    case 404:
    case 409:
    case 422:
      return e.message || 'La operación no se pudo completar.'
    default:
      return 'Ocurrió un error inesperado. Inténtalo más tarde.'
  }
})
</script>

<template>
  <div v-if="error" class="mensaje-error" role="alert">
    <p class="mensaje-error__texto">{{ texto }}</p>
    <ul v-if="error.details.length" class="mensaje-error__detalles">
      <li v-for="(d, i) in error.details" :key="`${d.campo}-${i}`">{{ d.mensaje }}</li>
    </ul>
    <button v-if="error.status === 401" type="button" class="mensaje-error__accion" @click="irAIniciarSesion">
      Iniciar sesión
    </button>
  </div>
</template>

<style scoped>
.mensaje-error {
  border: 1px solid var(--color-danger-border);
  background: var(--color-danger-bg);
  color: var(--color-danger);
  border-radius: 8px;
  padding: 0.75rem 1rem;
}
.mensaje-error__texto {
  margin: 0;
}
.mensaje-error__detalles {
  margin: 0.5rem 0 0;
  padding-left: 1.2rem;
}
.mensaje-error__accion {
  margin-top: 0.6rem;
  border: 0;
  border-radius: 6px;
  padding: 0.4rem 0.9rem;
  background: var(--color-danger);
  color: var(--color-text-inverse);
  cursor: pointer;
}
</style>
