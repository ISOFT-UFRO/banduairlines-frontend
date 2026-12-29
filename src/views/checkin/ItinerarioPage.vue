<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import AlertaAviso from '../../components/checkin/base/AlertaAviso.vue'
import BotonAccion from '../../components/checkin/base/BotonAccion.vue'
import MigaPan from '../../components/checkin/base/MigaPan.vue'
import TarjetaTramo from '../../components/checkin/itinerario/TarjetaTramo.vue'
import { useReloj } from '../../composables/checkin/useReloj'
import { codigoDeError, itinerarioService, type ItinerarioService } from '../../services/checkin/index'
import { obtenerToken } from '../../services/checkin/sesion'
import type { CodigoErrorCancelacion } from '../../types/checkin/cancelacion'
import type { Itinerario } from '../../types/checkin/itinerario'
import type { ElementoMigaPan } from '../../types/checkin/navegacion'
import { MS_POR_MINUTO, pluralizar } from '../../utils/checkin/cancelacion'
import { formatearDuracion, formatearFechaConDia } from '../../utils/checkin/fechas'
import { ofreceCheckin, rutaItinerario, textoConexion } from '../../utils/checkin/itinerario'
import '../../styles/checkin.css'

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
const codigoError = ref<CodigoErrorCancelacion>('DESCONOCIDO')

const migaPan = computed<ElementoMigaPan[]>(() => [
  { etiqueta: 'Mis reservas', destino: 'mis-reservas' },
  { etiqueta: props.pnr, destino: 'detalle-reserva' },
  { etiqueta: 'Itinerario' },
])

const cancelada = computed(() => itinerario.value?.estadoReserva === 'CANCELADA')
const tramos = computed(() => {
  if (!itinerario.value || itinerario.value.enReasignacion || cancelada.value) return []
  return itinerario.value.tramos
})
const conexiones = computed(() => tramos.value.map((tramo, i) => textoConexion(tramo, tramos.value[i + 1])))
const mostrarCheckin = computed(
  () => itinerario.value?.estadoReserva === 'CONFIRMADA' && ofreceCheckin(tramos.value, ahora.value),
)
const hayEstados = computed(() => tramos.value.some((tramo) => tramo.estado !== null))

const subtitulo = computed(() => {
  const primero = tramos.value[0]
  if (!primero) return `Reserva ${props.pnr}`
  return [
    rutaItinerario(tramos.value),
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
  try {
    itinerario.value = await props.servicio.obtenerItinerario(props.pnr)
  } catch (error) {
    codigoError.value = codigoDeError(error)
  } finally {
    cargando.value = false
  }
}

// Qué mostrar y a dónde enviar al usuario cuando reintentar no sirve.
const problema = computed<{ titulo: string; texto: string; accion?: { etiqueta: string; ruta: RouteLocationRaw } }>(() => {
  if (codigoError.value === 'NO_AUTENTICADO') {
    return {
      titulo: 'Tu sesión expiró',
      texto: 'Inicia sesión nuevamente para ver tu itinerario.',
      accion: {
        etiqueta: 'Iniciar sesión',
        ruta: { path: '/cuentas/inicio-sesion', query: { redirect: router.currentRoute.value.fullPath } },
      },
    }
  }
  if (codigoError.value === 'RESERVA_NO_ENCONTRADA') {
    return obtenerToken()
      ? { titulo: 'No encontramos esta reserva', texto: `La reserva ${props.pnr} no está asociada a tu cuenta.` }
      : {
          titulo: 'Primero busca tu reserva',
          texto: 'Para ver el itinerario sin iniciar sesión, búscala con tu correo y tu código de reserva.',
          accion: { etiqueta: 'Buscar mi reserva', ruta: { name: 'checkin-formulario' } },
        }
  }
  return {
    titulo: 'Itinerario no disponible',
    texto: 'Ocurrió un error interno al cargar tu itinerario. Inténtalo nuevamente en unos minutos.',
  }
})

// Check-In aún no tiene pantalla de detalle de reserva: se vuelve a la lista, donde está su tarjeta.
function volver() {
  router.push({ name: 'checkin-reservas' })
}

function hacerCheckin() {
  router.push(
    obtenerToken()
      ? { name: 'checkin-pasajeros', query: { codigo: props.pnr } }
      : { name: 'checkin-invitado-formulario' },
  )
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
          <p v-if="hayEstados" class="itinerario__actualizacion">
            Estado actualizado {{ actualizacion }} · fuente: Tracking
          </p>
        </header>

        <p v-if="cargando" class="itinerario__cargando" role="status">Cargando tu itinerario…</p>

        <AlertaAviso v-else-if="itinerario?.enReasignacion" role="status" tono="advertencia" titulo="Tu vuelo se está reasignando">
          No mostramos los tramos mientras tanto. Te avisaremos cuando el nuevo vuelo esté confirmado.
        </AlertaAviso>

        <AlertaAviso v-else-if="cancelada" role="status" tono="advertencia" titulo="Esta reserva está cancelada">
          Sus vuelos ya no forman parte de tu viaje.
        </AlertaAviso>

        <AlertaAviso v-else-if="!tramos.length" role="alert" tono="peligro" :titulo="problema.titulo">
          {{ problema.texto }}
        </AlertaAviso>

        <ol v-else class="itinerario__tramos">
          <li v-for="(tramo, indice) in tramos" :key="`${tramo.numeroVuelo}-${tramo.salida}`" class="itinerario__tramo">
            <TarjetaTramo :tramo="tramo" :numero="indice + 1" :inicio-viaje="tramos[0]!.salida" />
            <p v-if="conexiones[indice]" class="itinerario__conexion">{{ conexiones[indice] }}</p>
          </li>
        </ol>

        <div v-if="!cargando" class="itinerario__acciones">
          <BotonAccion @click="volver">Volver a la reserva</BotonAccion>
          <BotonAccion v-if="mostrarCheckin" variante="primario" @click="hacerCheckin">Hacer check-in</BotonAccion>
          <BotonAccion
            v-else-if="!itinerario && problema.accion"
            variante="primario"
            @click="router.push(problema.accion.ruta)"
          >
            {{ problema.accion.etiqueta }}
          </BotonAccion>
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
  font-family: var(--font-family-base);
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-navy);
}

.itinerario__subtitulo {
  margin: 6px 0 0;
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.itinerario__actualizacion {
  margin: 0;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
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
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
  color: var(--color-primario);
  background: var(--color-info-suave);
}

.itinerario__acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
</style>
