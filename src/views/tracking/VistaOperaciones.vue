<script setup lang="ts">
import { computed, inject, onUnmounted, ref, watch } from 'vue'
import { RouterLink, routerKey } from 'vue-router'
import { crearError } from '../../api/errores'
import { asegurarAeropuertos, fuente, MODO_FUENTE } from '../../api/fuente'
import CabeceraTracking from '../../components/tracking/CabeceraTracking.vue'
import InspectorVuelo from '../../components/tracking/InspectorVuelo.vue'
import MensajeError from '../../components/tracking/MensajeError.vue'
import ModalBase from '../../components/tracking/ModalBase.vue'
import ModalCambioEstado from '../../components/tracking/ModalCambioEstado.vue'
import FooterGlobal from '../../core/FooterGlobal.vue'
import ResumenOperaciones from '../../components/tracking/ResumenOperaciones.vue'
import TablaOperaciones from '../../components/tracking/TablaOperaciones.vue'
import { hoyChile } from '../../utils/tracking/tiempo'
import { usarSesion } from '../../composables/tracking/sesion'
import type { ApiError, EstadoVuelo, ResumenVuelo } from '../../types/tracking/tracking'

const SIN_SESION = 'Inicia sesión con una cuenta de administrador para ver las operaciones del día.'
const tieneRouter = inject(routerKey, null) !== null
const sesion = usarSesion()
const errorAcceso = computed(() => {
  const rol = sesion.value?.rol
  if (rol === 'ADMINISTRADOR') return null
  return rol
    ? crearError(403, 'ACCESO_DENEGADO', 'No tienes permisos para esta acción', '/admin/tracking')
    : crearError(401, 'NO_AUTENTICADO', 'Autenticación requerida o token inválido', '/admin/tracking')
})

const listo = ref(false)
const sinAeropuertos = ref(false)
const fecha = ref(hoyChile())
const estado = ref<EstadoVuelo | null>(null)
const vuelosDia = ref<ResumenVuelo[]>([])
const fechaDia = ref<string | null>(null)
const vuelosFiltrados = ref<ResumenVuelo[]>([])
const cargando = ref(false)
const error = ref<ApiError | null>(null)
const vueloCambio = ref<number | null>(null)
const vueloHistorial = ref<number | null>(null)

const vuelosTabla = computed(() => (estado.value ? vuelosFiltrados.value : vuelosDia.value))
const codigoHistorial = computed(
  () => vuelosDia.value.find((v) => v.vueloId === vueloHistorial.value)?.codigoVuelo ?? '',
)

// El resumen muestra el día completo; la tabla, lo que devuelve el backend con el filtro de estado.
let consulta = 0
async function cargar(refrescarDia = true) {
  const id = ++consulta
  const f = fecha.value
  const e = estado.value
  const pedirDia = refrescarDia || fechaDia.value !== f
  cargando.value = true
  vuelosFiltrados.value = []
  try {
    const [dia, filtrados] = await Promise.all([
      pedirDia ? fuente.tablero({ fecha: f }) : vuelosDia.value,
      e ? fuente.tablero({ fecha: f, estado: e }) : [],
    ])
    if (id !== consulta) return
    vuelosDia.value = dia
    fechaDia.value = f
    vuelosFiltrados.value = filtrados
    error.value = null
  } catch (err) {
    if (id === consulta) error.value = err as ApiError
  } finally {
    if (id === consulta) cargando.value = false
  }
}

function alActualizar() {
  vueloCambio.value = null
  void cargar()
}

watch(fecha, () => void cargar())
watch(estado, () => void cargar(false))

let intervaloMock: number | undefined

function detenerRefrescoMock() {
  if (intervaloMock !== undefined) {
    window.clearInterval(intervaloMock)
    intervaloMock = undefined
  }
}

watch(
  () => errorAcceso.value === null,
  (esAdmin) => {
    detenerRefrescoMock()
    if (!esAdmin) return
    if (MODO_FUENTE === 'mock') {
      intervaloMock = window.setInterval(() => void cargar(), 15_000)
    }
    if (listo.value) return void cargar()
    void Promise.all([asegurarAeropuertos().catch(() => (sinAeropuertos.value = true)), cargar()]).then(
      () => (listo.value = true),
    )
  },
  { immediate: true },
)

onUnmounted(detenerRefrescoMock)
</script>

<template>
  <div class="operaciones-vista">
    <CabeceraTracking />
    <main class="operaciones-vista__contenido">
      <section v-if="errorAcceso" class="operaciones__acceso" aria-label="Acceso restringido">
        <MensajeError :error="errorAcceso" :texto-sin-sesion="SIN_SESION" />
        <div v-if="tieneRouter" class="operaciones__acciones-acceso">
          <RouterLink to="/" class="operaciones__enlace-secundario">Volver al inicio</RouterLink>
          <RouterLink v-if="errorAcceso.status === 403" to="/tracking" class="operaciones__enlace-secundario">
            Ir a Seguimiento
          </RouterLink>
          <RouterLink
            v-if="errorAcceso.status === 403"
            :to="{ path: '/cuentas/inicio-sesion', query: { redirect: '/admin/tracking' } }"
            class="operaciones__enlace-primario"
          >
            Cambiar a cuenta administrador
          </RouterLink>
        </div>
      </section>
      <p v-else-if="!listo" class="operaciones__aviso">Cargando…</p>
      <div v-else class="operaciones">
        <h1>Actualización operacional</h1>
        <MensajeError :error="error" :texto-sin-sesion="SIN_SESION" />
        <p v-if="sinAeropuertos" class="operaciones__aviso">
          No se pudieron cargar los aeropuertos: las horas se muestran en hora de Chile.
        </p>
        <ResumenOperaciones :vuelos="vuelosDia" @filtrar="estado = $event" />
        <TablaOperaciones
          v-model:fecha="fecha"
          v-model:estado="estado"
          :vuelos="vuelosTabla"
          :cargando="cargando"
          @refrescar="cargar()"
          @actualizar="vueloCambio = $event"
          @ver-historial="vueloHistorial = $event"
        />
        <ModalCambioEstado :vuelo-id="vueloCambio" @cerrar="vueloCambio = null" @actualizado="alActualizar" />
        <ModalBase :abierto="vueloHistorial !== null" :titulo="`Vuelo ${codigoHistorial}`" @cerrar="vueloHistorial = null">
          <InspectorVuelo :vuelo-id="vueloHistorial" />
        </ModalBase>
      </div>
    </main>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.operaciones-vista {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
}
.operaciones-vista__contenido {
  flex: 1;
  width: min(1120px, calc(100% - 2rem));
  margin: 0 auto;
  padding: 1.75rem 0 2rem;
}
.operaciones {
  display: grid;
  gap: 1.5rem;
}
.operaciones h1 {
  margin: 0;
}
.operaciones__aviso {
  margin: 0;
  color: var(--color-text-muted);
}
.operaciones__acceso {
  display: grid;
  gap: 1rem;
  max-width: 680px;
}
.operaciones__acciones-acceso {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.operaciones__enlace-primario,
.operaciones__enlace-secundario {
  display: inline-flex;
  align-items: center;
  padding: 0.45rem 0.9rem;
  border-radius: 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}
.operaciones__enlace-primario {
  background: var(--color-primary);
  color: var(--color-text-inverse);
}
.operaciones__enlace-primario:hover {
  background: var(--color-primary-hover);
}
.operaciones__enlace-secundario {
  background: var(--color-bg-surface);
  color: var(--color-secondary);
  border: 1px solid var(--color-border-strong);
}
.operaciones__enlace-secundario:hover {
  background: var(--color-bg-muted);
}
</style>
