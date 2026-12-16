<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { obtenerDisponibilidad } from '../../services/busqueda/disponibilidad'
import type { ClaseCabinaDisponibilidad } from '../../types/busqueda/disponibilidad'
import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'
import { etiquetaCabina, precioClp } from '../../utils/busqueda/formatoItinerario'

const props = defineProps<{
  vueloId: number
  pasajeros: PasajerosBusqueda
  cabinaActual?: ClaseCabinaDisponibilidad['claseCabina']
}>()

const emit = defineEmits<{
  elegirCabina: [clase: ClaseCabinaDisponibilidad['claseCabina']]
}>()

const clases = ref<ClaseCabinaDisponibilidad[]>([])
const cargando = ref(true)
const error = ref('')
let consulta: AbortController | undefined

async function cargar() {
  consulta?.abort()
  const actual = new AbortController()
  consulta = actual
  cargando.value = true
  error.value = ''
  try {
    const lista = await obtenerDisponibilidad(props.vueloId, props.pasajeros, actual.signal)
    if (!actual.signal.aborted) clases.value = lista
  } catch (e) {
    if (actual.signal.aborted) return
    error.value = e instanceof Error && !(e instanceof TypeError)
      ? e.message
      : 'No se pudo consultar la disponibilidad. Intenta nuevamente.'
  } finally {
    if (!actual.signal.aborted) cargando.value = false
  }
}

watch(() => [props.vueloId, props.pasajeros], cargar, { immediate: true, deep: true })
onUnmounted(() => consulta?.abort())

function porcentajeOcupado(clase: ClaseCabinaDisponibilidad) {
  return clase.capacidadTotal ? Math.round((clase.asientosOcupados / clase.capacidadTotal) * 100) : 100
}
</script>

<template>
  <div class="disponibilidad">
    <p v-if="cargando" role="status">Consultando disponibilidad…</p>
    <div v-else-if="error" role="alert" class="disponibilidad__error">
      {{ error }} <button type="button" @click="cargar">Reintentar</button>
    </div>
    <p v-else-if="clases.length === 0">Este vuelo no tiene clases de cabina configuradas.</p>

    <ul v-else class="cabinas">
      <li v-for="clase in clases" :key="clase.claseCabina" class="cabina" :class="{ 'cabina--agotada': !clase.disponible }">
        <div class="cabina__titulo">
          <strong>{{ etiquetaCabina(clase.claseCabina) }}</strong>
          <span class="estado" :class="clase.disponible ? 'estado--ok' : 'estado--agotado'">
            {{ clase.disponible ? 'Disponible' : 'Sin disponibilidad' }}
          </span>
        </div>
        <div class="barra" role="img"
          :aria-label="clase.asientosDisponibles + ' de ' + clase.capacidadTotal + ' asientos disponibles'">
          <span :style="{ width: porcentajeOcupado(clase) + '%' }"></span>
        </div>
        <p>{{ clase.asientosDisponibles }} de {{ clase.capacidadTotal }} asientos libres</p>
        <p v-if="clase.precioDesde !== null && clase.disponible" class="cabina__precio">
          Desde {{ precioClp(clase.precioDesde) }}
        </p>
        <p v-if="clase.packsDisponibles.length" class="cabina__packs">
          Packs: {{ clase.packsDisponibles.join(', ') }}
        </p>
        <button
          v-if="clase.disponible && cabinaActual !== clase.claseCabina"
          type="button"
          class="cabina__elegir"
          @click="emit('elegirCabina', clase.claseCabina)"
        >
          Ver tarifas en {{ etiquetaCabina(clase.claseCabina) }}
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.disponibilidad { margin-top: 8px; }
.cabinas { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; }
.cabina { border: 1px solid #d8e0ef; border-radius: 10px; padding: 12px; display: grid; gap: 6px; }
.cabina p { margin: 0; font-size: .85rem; color: #51607d; }
.cabina--agotada { opacity: .65; }
.cabina__titulo { display: flex; justify-content: space-between; gap: 8px; align-items: center; }
.cabina__precio { color: #2b6de8 !important; font-weight: 700; }
.estado { font-size: .75rem; border-radius: 999px; padding: 2px 8px; }
.estado--ok { background: #dcfce7; color: #166534; }
.estado--agotado { background: #fee2e2; color: #991b1b; }
.barra { height: 6px; border-radius: 999px; background: #dcfce7; overflow: hidden; }
.barra span { display: block; height: 100%; background: #2b6de8; }
.cabina__elegir { justify-self: start; margin-top: 2px; padding: 4px 10px; border: 1px solid #2b6de8; border-radius: 6px; background: #fff; color: #2b6de8; font-size: .78rem; font-weight: 600; cursor: pointer; }
.cabina__elegir:hover { background: #eff5ff; }
.disponibilidad__error { color: #991b1b; }
</style>
