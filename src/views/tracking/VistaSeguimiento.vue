<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { asegurarAeropuertos, fuente } from '../../api/fuente'
import BuscadorVuelo from '../../components/tracking/BuscadorVuelo.vue'
import CabeceraTracking from '../../components/tracking/CabeceraTracking.vue'
import InspectorVuelo from '../../components/tracking/InspectorVuelo.vue'
import ListaVuelos from '../../components/tracking/ListaVuelos.vue'
import MensajeError from '../../components/tracking/MensajeError.vue'
import ModalBase from '../../components/tracking/ModalBase.vue'
import FooterGlobal from '../../core/FooterGlobal.vue'
import { usarSesion } from '../../composables/tracking/sesion'
import type { ApiError, ResumenVuelo, SeguimientoVuelo } from '../../types/tracking/tracking'

const props = defineProps<{ vueloId?: number }>()

const sesion = usarSesion()
const rol = computed(() => sesion.value?.rol ?? null)
const listo = ref(false)
const sinAeropuertos = ref(false)
const vuelos = ref<ResumenVuelo[]>([])
const errorLista = ref<ApiError | null>(null)
const errorBusqueda = ref<ApiError | null>(null)
const seleccionado = ref<number | null>(null)
const encontrado = ref<SeguimientoVuelo>()

let consultaLista = 0
async function cargarLista() {
  const id = ++consultaLista
  vuelos.value = []
  errorLista.value = null
  if (!rol.value) return
  try {
    const lista = rol.value === 'PASAJERO' ? await fuente.misVuelos() : await fuente.tablero()
    if (id === consultaLista) vuelos.value = lista
  } catch (e) {
    if (id === consultaLista) errorLista.value = e as ApiError
  }
}

function alEncontrar(seg: SeguimientoVuelo) {
  errorBusqueda.value = null
  encontrado.value = seg
  seleccionado.value = seg.vueloId
}

function alSeleccionar(vueloId: number | null) {
  errorBusqueda.value = null
  encontrado.value = undefined
  seleccionado.value = vueloId
}

function cerrarModal() {
  alSeleccionar(null)
}

// Título del modal: el código del vuelo abierto (desde la búsqueda o desde la lista).
const tituloModal = computed(() => {
  if (encontrado.value) return encontrado.value.codigoVuelo
  const v = vuelos.value.find((x) => x.vueloId === seleccionado.value)
  return v?.codigoVuelo ?? 'Detalle del vuelo'
})

watch(
  () => props.vueloId,
  (vueloId) => alSeleccionar(vueloId ?? null),
  { immediate: true },
)
watch(rol, () => {
  errorBusqueda.value = null
  void cargarLista()
})

void Promise.all([
  asegurarAeropuertos().catch(() => (sinAeropuertos.value = true)),
  cargarLista(),
]).then(() => (listo.value = true))
</script>

<template>
  <div class="seguimiento-vista">
    <CabeceraTracking />
    <main class="seguimiento-vista__contenido">
      <p v-if="!listo" class="seguimiento__vacio">Cargando…</p>
      <div v-else class="seguimiento">
        <header class="seguimiento__cabecera">
          <h1>Seguimiento de vuelos</h1>
          <BuscadorVuelo @encontrado="alEncontrar" @error="errorBusqueda = $event" />
          <MensajeError :error="errorBusqueda" />
          <p v-if="sinAeropuertos" class="seguimiento__aviso">
            No se pudieron cargar los aeropuertos: las horas se muestran en hora de Chile.
          </p>
        </header>

        <div class="seguimiento__cuerpo">
          <aside v-if="rol" class="seguimiento__lista">
            <h2>{{ rol === 'PASAJERO' ? 'Mis vuelos' : 'Vuelos de hoy' }}</h2>
            <MensajeError :error="errorLista" />
            <ListaVuelos v-if="!errorLista" :vuelos="vuelos" :seleccionado="seleccionado" @seleccionar="alSeleccionar" />
          </aside>
          <p v-else class="seguimiento__vacio">Escribe el código de tu vuelo para ver su estado.</p>
        </div>

        <ModalBase :abierto="seleccionado !== null" :titulo="tituloModal" @cerrar="cerrarModal">
          <InspectorVuelo :vuelo-id="seleccionado" :seguimiento="encontrado" />
        </ModalBase>
      </div>
    </main>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.seguimiento-vista {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
}
.seguimiento-vista__contenido {
  flex: 1;
  width: min(1120px, calc(100% - 2rem));
  margin: 0 auto;
  padding: 1.75rem 0 2rem;
}
.seguimiento {
  display: grid;
  gap: 1.5rem;
}
.seguimiento__cabecera {
  display: grid;
  gap: 0.75rem;
}
.seguimiento__cabecera h1 {
  margin: 0;
}
.seguimiento__cuerpo {
  display: grid;
  gap: 1.5rem;
}
.seguimiento__lista h2 {
  margin-top: 0;
  font-size: var(--font-size-md);
}
.seguimiento__vacio,
.seguimiento__aviso {
  color: var(--color-text-muted);
}
.seguimiento__aviso {
  margin: 0;
  font-size: var(--font-size-sm);
}
</style>
