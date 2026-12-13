<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ReservaCard from '../components/ReservaCard.vue'
import SinReservas from '../components/SinReservas.vue'
import { obtenerReserva } from '../services/reservaGuardada'
import { listarReservasUsuario, type ReservaCheckin } from '../services/reservasService'

const route = useRoute()
const router = useRouter()

const reservas = ref<ReservaCheckin[]>([])
const cargando = ref(false)
const error = ref<string | null>(null)

// (PLACEHOLDER) /checkin/reservas?usuario=2, luego se conecta con la pantalla apropiada
const idUsuario = computed(() => {
  const valor = Number(route.query.usuario)
  return Number.isInteger(valor) && valor > 0 ? valor : null
})

async function cargarReservas(id: number | null) {
  error.value = null

  if (id === null) {
    const guardada = obtenerReserva()
    reservas.value = guardada ? [guardada] : []
    return
  }

  cargando.value = true
  try {
    reservas.value = await listarReservasUsuario(id)
  } catch {
    reservas.value = []
    error.value = 'No pudimos cargar tus reservas. Intenta nuevamente más tarde.'
  } finally {
    cargando.value = false
  }
}

watch(idUsuario, cargarReservas, { immediate: true })

function verTarjetas(reserva: ReservaCheckin) {
  router.push({
    name: 'checkin-tarjetas',
    params: { codigo: reserva.codigo_pnr },
    query: idUsuario.value ? { usuario: idUsuario.value } : {},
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
        <ReservaCard
          v-for="reserva in reservas"
          :key="reserva.codigo_pnr"
          :reserva="reserva"
          @ver-tarjetas="verTarjetas"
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

.lista {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
