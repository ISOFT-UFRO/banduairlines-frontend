<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import ReservaCard from '../../components/checkin/ReservaCard.vue'
import SinReservas from '../../components/checkin/SinReservas.vue'
import { obtenerReserva } from '../../services/checkin/reservaGuardada'
import { listarReservasUsuario, type ReservaCheckin } from '../../services/checkin/reservasService'
import { obtenerToken, SesionRequeridaError } from '../../services/checkin/sesion'

const router = useRouter()

const reservas = ref<ReservaCheckin[]>([])
const cargando = ref(false)
const error = ref<string | null>(null)

// Con sesión se listan las reservas del token; sin sesión, la encontrada en el formulario invitado
async function cargarReservas() {
  error.value = null

  if (!obtenerToken()) {
    const guardada = obtenerReserva()
    reservas.value = guardada ? [guardada] : []
    return
  }

  cargando.value = true
  try {
    reservas.value = await listarReservasUsuario()
  } catch (e) {
    reservas.value = []
    error.value =
      e instanceof SesionRequeridaError
        ? 'Tu sesión expiró. Inicia sesión nuevamente para ver tus reservas.'
        : 'No pudimos cargar tus reservas. Intenta nuevamente más tarde.'
  } finally {
    cargando.value = false
  }
}

onMounted(cargarReservas)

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

// Pantallas de compañeros del módulo. Reciben la reserva por ?codigo=PNR.
const PANTALLAS = {
  realizarCheckin: '/checkin/checkin', // Fernando, RF-06
  modificarReserva: '/checkin/cambio/asiento',
} as const

const aviso = ref<string | null>(null)

// Mientras la pantalla no esté registrada en el router se avisa en vez de navegar a una página vacía.
function irAPantalla(path: string, reserva: ReservaCheckin) {
  aviso.value = null
  if (!router.getRoutes().some((r) => r.path === path)) {
    aviso.value = 'Esta funcionalidad aún no está disponible. Intenta nuevamente más tarde.'
    return
  }
  router.push({
    path,
    query: { codigo: reserva.codigo_pnr },
  })
}
</script>

<template>
  <main class="pagina">
    <div class="contenido">
      <header class="encabezado">
        <h1 class="titulo">Mis reservas</h1>
        <p class="subtitulo">Visualiza tus reservas</p>
      </header>

      <p v-if="cargando" class="mensaje">Cargando reservas...</p>
      <div v-else-if="error" class="mensaje mensaje-error" role="alert">{{ error }}</div>
      <SinReservas v-else-if="reservas.length === 0" />
      <div v-else class="lista">
        <p v-if="aviso" class="mensaje mensaje-aviso" role="status">{{ aviso }}</p>
        <ReservaCard
          v-for="reserva in reservas"
          :key="reserva.codigo_pnr"
          :reserva="reserva"
          @ver-tarjetas="verTarjetas"
          @realizar-checkin="irAPantalla(PANTALLAS.realizarCheckin, $event)"
          @cancelar="cancelarReserva"
          @modificar="irAPantalla(PANTALLAS.modificarReserva, $event)"
        />
      </div>
    </div>
  </main>
</template>

<style scoped>
.pagina {
  box-sizing: border-box;
  flex: 1;
  min-height: 100svh;
  padding: 32px 16px 48px;
  background: #d9d9d9;
  font-family: Inter, system-ui, 'Segoe UI', Roboto, sans-serif;
  line-height: 1.3;
  letter-spacing: normal;
}

.contenido {
  max-width: 876px;
  margin: 0 auto;
  text-align: left;
}

.encabezado {
  margin-bottom: 18px;
}

.titulo {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.3px;
  color: #0b2559;
}

.subtitulo {
  margin: 4px 0 0;
  font-size: 14px;
  color: #0b3a80;
}

.mensaje {
  margin: 0;
  padding: 16px;
  border-radius: 8px;
  background: #fff;
  font-size: 12px;
  color: #1a1a1a;
}

.mensaje-error {
  border: 1px solid #c62828;
  color: #c62828;
}

.mensaje-aviso {
  border-left: 3px solid #005ae0;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
