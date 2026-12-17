<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import AlertaAviso from '../../components/checkin/base/AlertaAviso.vue'
import BotonAccion from '../../components/checkin/base/BotonAccion.vue'
import MigaPan from '../../components/checkin/base/MigaPan.vue'
import TarjetaTramo from '../../components/checkin/itinerario/TarjetaTramo.vue'
import { useReloj } from '../../composables/checkin/useReloj'
import { itinerarioService, type ItinerarioService } from '../../services/checkin/index'
import type { Itinerario } from '../../types/checkin/itinerario'
import type { ElementoMigaPan } from '../../types/checkin/navegacion'
import { MS_POR_MINUTO, pluralizar } from '../../utils/checkin/cancelacion'
import { formatearDuracion, formatearFechaConDia } from '../../utils/checkin/fechas'
import { ofreceCheckin, textoConexion } from '../../utils/checkin/itinerario'
import '../../styles/checkin.css'

// La pantalla de check-in (RF-06) todavía no está registrada en el router.
const RUTA_CHECKIN = '/checkin/checkin'

const props = withDefaults(
  defineProps<{
    pnr: string
    servicio?: ItinerarioService
  }>(),
  {
    servicio: () => itinerarioService,
  },
)

const router = useRouter()
const ahora = useReloj()
const itinerario = ref<Itinerario | null>(null)
const cargando = ref(true)
const avisoCheckin = ref(false)

const migaPan = computed<ElementoMigaPan[]>(() => [
  { etiqueta: 'Mis reservas', destino: 'mis-reservas' },
  { etiqueta: props.pnr, destino: 'detalle-reserva' },
  { etiqueta: 'Itinerario' },
])

const tramos = computed(() => (itinerario.value?.enReasignacion ? [] : (itinerario.value?.tramos ?? [])))
const conexiones = computed(() => tramos.value.map((tramo, i) => textoConexion(tramo, tramos.value[i + 1])))
const mostrarCheckin = computed(() => ofreceCheckin(tramos.value))

const subtitulo = computed(() => {
  const primero = tramos.value[0]
  const ultimo = tramos.value[tramos.value.length - 1]
  if (!primero || !ultimo) return `Reserva ${props.pnr}`
  return [
    `${primero.origen.ciudad} → ${ultimo.destino.ciudad}`,
    formatearFechaConDia(primero.salida),
    pluralizar(tramos.value.length, 'tramo', 'tramos'),
    `reserva ${props.pnr}`,
  ].join(' · ')
})

const actualizacion = computed(() => {
  if (!itinerario.value) return ''
  const minutos = Math.round((ahora.value.getTime() - Date.parse(itinerario.value.actualizadoEn)) / MS_POR_MINUTO)
  return minutos < 1 ? 'hace menos de 1 min' : `hace ${formatearDuracion(minutos)}`
})

async function cargar() {
  cargando.value = true
  itinerario.value = null
  avisoCheckin.value = false
  try {
    itinerario.value = await props.servicio.obtenerItinerario(props.pnr)
  } catch {
    itinerario.value = null
  } finally {
    cargando.value = false
  }
}

// Check-In aún no tiene pantalla de detalle de reserva: se vuelve a la lista, donde está su tarjeta.
function volver() {
  router.push({ name: 'checkin-reservas' })
}

function hacerCheckin() {
  if (!router.getRoutes().some((ruta) => ruta.path === RUTA_CHECKIN)) {
    avisoCheckin.value = true
    return
  }
  router.push({ path: RUTA_CHECKIN, query: { codigo: props.pnr } })
}

watch(() => props.pnr, cargar, { immediate: true })
</script>

<template>
  <div class="checkin-marco">
    <NavbarGlobal />
    <div class="checkin-modulo itinerario">
      <div class="itinerario__contenido">
        <MigaPan :elementos="migaPan" @navegar="volver" />

        <header class="itinerario__encabezado">
          <div>
            <h1 class="itinerario__titulo">Itinerario de tu viaje</h1>
            <p class="itinerario__subtitulo">{{ subtitulo }}</p>
          </div>
          <p v-if="tramos.length" class="itinerario__actualizacion">
            Estado actualizado {{ actualizacion }} · fuente: Tracking
          </p>
        </header>

        <p v-if="cargando" class="itinerario__cargando" role="status">Cargando tu itinerario…</p>

        <AlertaAviso v-else-if="itinerario?.enReasignacion" role="status" tono="advertencia" titulo="Tu vuelo se está reasignando">
          No mostramos los tramos mientras tanto. Te avisaremos cuando el nuevo vuelo esté confirmado.
        </AlertaAviso>

        <AlertaAviso v-else-if="!tramos.length" role="alert" tono="peligro" titulo="Itinerario no disponible">
          Ocurrió un error interno al cargar tu itinerario. Inténtalo nuevamente en unos minutos.
        </AlertaAviso>

        <ol v-else class="itinerario__tramos">
          <li v-for="(tramo, indice) in tramos" :key="`${tramo.numeroVuelo}-${tramo.salida}`" class="itinerario__tramo">
            <TarjetaTramo :tramo="tramo" :numero="indice + 1" :inicio-viaje="tramos[0]!.salida" />
            <p v-if="conexiones[indice]" class="itinerario__conexion">{{ conexiones[indice] }}</p>
          </li>
        </ol>

        <AlertaAviso v-if="avisoCheckin" role="status" titulo="El check-in aún no está disponible desde aquí">
          Intenta nuevamente más tarde.
        </AlertaAviso>

        <div v-if="!cargando" class="itinerario__acciones">
          <BotonAccion @click="volver">Volver a la reserva</BotonAccion>
          <BotonAccion v-if="mostrarCheckin" variante="primario" @click="hacerCheckin">Hacer check-in</BotonAccion>
          <BotonAccion v-else-if="!itinerario" variante="primario" @click="cargar">Reintentar</BotonAccion>
        </div>
      </div>
    </div>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.checkin-marco {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.itinerario {
  flex: 1;
  min-height: 0;
  padding: 36px 24px 64px;
}

.itinerario__contenido {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
  max-width: 1200px;
  margin: 0 auto;
}

.itinerario__encabezado {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px 24px;
}

.itinerario__titulo {
  margin: 0;
  font-family: var(--fuente);
  font-size: 32px;
  font-weight: 700;
  line-height: 45px;
  letter-spacing: normal;
  color: var(--color-navy);
}

.itinerario__subtitulo {
  margin: 6px 0 0;
  font-size: 16px;
  line-height: 22px;
  color: var(--color-texto-secundario);
}

.itinerario__actualizacion {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--color-texto-tenue);
}

.itinerario__cargando {
  margin: 0;
  color: var(--color-texto-secundario);
}

.itinerario__tramos,
.itinerario__tramo {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
  margin: 0;
  padding: 0;
  list-style: none;
}

.itinerario__conexion {
  align-self: flex-start;
  margin: 0;
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
  color: var(--color-primario);
  background: var(--color-info-suave);
}

.itinerario__acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
</style>
