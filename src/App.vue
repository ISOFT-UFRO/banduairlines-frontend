<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import rutasCuentas from './modules/cuentas/routes'
import { cerrarSesion, obtenerSesion } from './modules/cuentas/services/inicioSesionService'

const rutaActual = ref(window.location.pathname)
const sesionActiva = ref(Boolean(obtenerSesion()))
const cerrandoSesion = ref(false)
const errorCierreSesion = ref('')
const versionSesion = ref(0)
let temporizadorSesion: ReturnType<typeof setTimeout> | undefined
const rutaResolucion = computed(() =>
  rutaActual.value === '/' ? '/cuentas/inicio-sesion' : rutaActual.value,
)
const rutasProtegidas = new Set(['/cuentas/baja', '/cuentas/administradores'])
const vistaActual = computed(() =>
  rutasCuentas.find(({ path }) => path === rutaResolucion.value)?.component ?? null,
)

function navegar(ruta: string) {
  if (rutaActual.value === ruta) return
  window.history.pushState({}, '', ruta)
  rutaActual.value = ruta
}

function sincronizarRuta() {
  rutaActual.value = window.location.pathname
  sincronizarSesion()
}

function sincronizarSesion() {
  const sesion = obtenerSesion()
  const estabaActiva = sesionActiva.value
  sesionActiva.value = Boolean(sesion)
  if (estabaActiva !== sesionActiva.value) versionSesion.value++
  if (sesionActiva.value) errorCierreSesion.value = ''
  if (temporizadorSesion) clearTimeout(temporizadorSesion)
  temporizadorSesion = undefined
  if (sesion) {
    temporizadorSesion = setTimeout(sincronizarSesion, Math.min(Math.max(0, sesion.expiraEn - Date.now()) + 1, 2_147_483_647))
  } else if (rutasProtegidas.has(rutaResolucion.value)) {
    navegar('/cuentas/inicio-sesion')
  }
}

async function cerrarSesionActual() {
  if (cerrandoSesion.value) return
  cerrandoSesion.value = true
  errorCierreSesion.value = ''
  try {
    await cerrarSesion()
  } catch {
    errorCierreSesion.value = 'La sesión se cerró en este dispositivo, pero el servidor no confirmó la revocación.'
  } finally {
    sincronizarSesion()
    cerrandoSesion.value = false
    navegar('/cuentas/inicio-sesion')
  }
}

onMounted(() => {
  window.addEventListener('popstate', sincronizarRuta)
  window.addEventListener('focus', sincronizarSesion)
  sincronizarSesion()
})
onUnmounted(() => {
  window.removeEventListener('popstate', sincronizarRuta)
  window.removeEventListener('focus', sincronizarSesion)
  if (temporizadorSesion) clearTimeout(temporizadorSesion)
})
</script>

<template>
  <header v-if="sesionActiva" class="barra-sesion">
    <button type="button" :disabled="cerrandoSesion" @click="cerrarSesionActual">
      {{ cerrandoSesion ? 'Cerrando sesión…' : 'Cerrar sesión' }}
    </button>
  </header>
  <p v-if="errorCierreSesion" class="error-cierre-sesion" role="alert">{{ errorCierreSesion }}</p>
  <component
    v-if="vistaActual"
    :is="vistaActual"
    :key="`${rutaResolucion}:${versionSesion}`"
    @crear-cuenta="navegar('/cuentas/registro')"
    @sesion-iniciada="sincronizarSesion"
    @sesion-terminada="sincronizarSesion"
  />
  <main v-else class="ruta-no-encontrada" aria-labelledby="titulo-no-encontrada">
    <h1 id="titulo-no-encontrada">Página no encontrada</h1>
    <p>La dirección no corresponde a una sección disponible.</p>
    <a href="/cuentas/inicio-sesion">Ir al inicio de sesión</a>
  </main>
</template>

<style scoped>
.barra-sesion {
  display: flex;
  justify-content: flex-end;
  padding: 0.6rem clamp(1rem, 3vw, 3rem);
  background: #d9d9d9;
}

.barra-sesion button {
  min-height: 44px;
  padding: 0.55rem 1rem;
  border: 1px solid #005be7;
  border-radius: 0.5rem;
  background: white;
  color: #005be7;
  font: inherit;
  cursor: pointer;
}

.barra-sesion button:hover:enabled {
  background: #005be7;
  color: white;
}

.barra-sesion button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.barra-sesion button:focus-visible {
  outline: 3px solid #00378a;
  outline-offset: 2px;
}

.error-cierre-sesion {
  width: min(100% - 2rem, 72rem);
  margin: 0.75rem auto;
  padding: 0.75rem 1rem;
  border: 1px solid #a11b29;
  border-radius: 0.5rem;
  background: #fff2f3;
  color: #8d1f2d;
}

.ruta-no-encontrada {
  min-height: 100svh;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1rem;
  padding: 2rem;
  background: #f4f6f9;
  color: #102d52;
  text-align: center;
}

.ruta-no-encontrada h1,
.ruta-no-encontrada p {
  margin: 0;
}

.ruta-no-encontrada h1 {
  font-size: clamp(1.75rem, 4vw, 2.5rem);
}

.ruta-no-encontrada a {
  color: #075bd8;
  font-weight: 600;
}

.ruta-no-encontrada a:focus-visible {
  outline: 3px solid #075bd8;
  outline-offset: 3px;
}
</style>
