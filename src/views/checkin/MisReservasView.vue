<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import InfoReservaModal from '../../components/checkin/InfoReservaModal.vue'
import ReservaCard from '../../components/checkin/ReservaCard.vue'
import SinReservas from '../../components/checkin/SinReservas.vue'
import { obtenerReserva } from '../../services/checkin/reservaGuardada'
import { listarReservasUsuario, type ReservaCheckin } from '../../services/checkin/reservasService'
import { SesionRequeridaError, usarSesion } from '../../services/checkin/sesion'
import '../../styles/checkin.css'

const router = useRouter()
const route = useRoute()
const sesion = usarSesion()

const reservas = ref<ReservaCheckin[]>([])
const cargando = ref(false)
const error = ref<string | null>(null)
const sesionExpirada = ref(false)
const reservaInfo = ref<ReservaCheckin | null>(null)

// Con sesión se listan las reservas del token; sin sesión, la encontrada en el formulario invitado
async function cargarReservas() {
  error.value = null
  sesionExpirada.value = false

  if (!sesion.value) {
    const guardada = obtenerReserva()
    reservas.value = guardada ? [guardada] : []
    return
  }

  cargando.value = true
  try {
    reservas.value = await listarReservasUsuario()
  } catch (e) {
    reservas.value = []
    sesionExpirada.value = e instanceof SesionRequeridaError
    error.value = sesionExpirada.value
      ? 'Tu sesión expiró. Inicia sesión nuevamente para ver tus reservas.'
      : 'No pudimos cargar tus reservas. Intenta nuevamente más tarde.'
  } finally {
    cargando.value = false
  }
}

// Se recarga al iniciar o cerrar sesión (banduairlines:sesion-cambiada), también desde otra pestaña.
watch(() => sesion.value?.token, cargarReservas, { immediate: true })

// Tras iniciar sesión, Cuentas devuelve al usuario a esta misma pantalla.
const inicioSesion = { path: '/cuentas/inicio-sesion', query: { redirect: route.fullPath } }

function verTarjetas(reserva: ReservaCheckin) {
  router.push({
    name: 'checkin-tarjetas',
    params: { codigo: reserva.codigo_pnr },
  })
}

// Gaspar, RF-05/RF-08: la pantalla de cancelación recibe el PNR en la ruta, igual que tarjetas.
function cancelarReserva(reserva: ReservaCheckin) {
  router.push({
    name: 'checkin-cancelar-reserva',
    params: { codigo: reserva.codigo_pnr },
  })
}

// Pantallas de compañeros del módulo (Fernando, RF-04 y RF-06). Reciben la reserva por ?codigo=PNR.
// Aún no están en src/router/checkin/routes.ts: sus botones se ocultan hasta que se registren.
const PANTALLAS = {
  realizarCheckin: '/checkin/checkin',
  modificarReserva: '/checkin/cambio/asiento',
} as const

const rutaRegistrada = (path: string) => router.getRoutes().some((r) => r.path === path)
const puedeRealizarCheckin = rutaRegistrada(PANTALLAS.realizarCheckin)
const puedeModificar = rutaRegistrada(PANTALLAS.modificarReserva)

function irAPantalla(path: string, reserva: ReservaCheckin) {
  router.push({
    path,
    query: { codigo: reserva.codigo_pnr },
  })
}

function verTarjetasDesdeInfo(reserva: ReservaCheckin) {
  reservaInfo.value = null
  verTarjetas(reserva)
}
</script>

<template>
  <div class="checkin-marco">
    <NavbarGlobal />
    <main class="pagina">
      <div class="contenido">
        <header class="encabezado-pagina">
          <h1 class="titulo">Mis reservas</h1>
          <p class="subtitulo">Visualiza tus reservas</p>
        </header>

        <p v-if="cargando" class="mensaje">Cargando reservas...</p>
        <div v-else-if="error" class="mensaje mensaje-error" role="alert">
          <p>{{ error }}</p>
          <RouterLink v-if="sesionExpirada" :to="inicioSesion" class="boton-sesion">Iniciar sesión</RouterLink>
        </div>
        <SinReservas v-else-if="reservas.length === 0" />
        <div v-else class="lista">
          <ReservaCard
            v-for="reserva in reservas"
            :key="reserva.codigo_pnr"
            :reserva="reserva"
            :puede-realizar-checkin="puedeRealizarCheckin"
            :puede-modificar="puedeModificar"
            @ver-tarjetas="verTarjetas"
            @realizar-checkin="irAPantalla(PANTALLAS.realizarCheckin, $event)"
            @cancelar="cancelarReserva"
            @info="reservaInfo = $event"
            @modificar="irAPantalla(PANTALLAS.modificarReserva, $event)"
          />
        </div>
      </div>

      <InfoReservaModal :reserva="reservaInfo" @cerrar="reservaInfo = null" @ver-tarjetas="verTarjetasDesdeInfo" />
    </main>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.checkin-marco {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: var(--color-bg-muted);
}

.pagina {
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  padding: 32px 16px 48px;
  background: var(--color-bg-muted);
  font-family: var(--font-family-base);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
}

.contenido {
  max-width: 876px;
  margin: 0 auto;
  text-align: left;
}

.encabezado-pagina {
  margin-bottom: 18px;
}

.titulo {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.subtitulo {
  margin: 4px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-secondary);
}

.mensaje {
  margin: 0;
  padding: 16px;
  border-radius: 8px;
  background: var(--color-bg-surface);
  font-size: var(--font-size-xs);
  color: var(--color-text-primary);
}

.mensaje-error {
  border: 1px solid var(--color-danger);
  color: var(--color-danger);
}

.mensaje-error p {
  margin: 0;
}

.boton-sesion {
  display: inline-block;
  margin-top: 12px;
  padding: 6px 12px;
  border-radius: 5px;
  background: var(--color-primary);
  font-size: var(--font-size-2xs);
  color: var(--color-text-inverse);
  text-decoration: none;
}

.boton-sesion:hover {
  background: var(--color-primary-hover);
}

.boton-sesion:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 2px;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
