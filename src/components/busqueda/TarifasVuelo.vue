<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { consultarTarifas } from '../../services/busqueda/tarifas'
import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'
import type { SeleccionTarifa, TarifaItinerario } from '../../types/busqueda/tarifas'
import { precioClp } from '../../utils/busqueda/formato'
import { resumenPasajeros, totalPasajeros } from '../../utils/busqueda/pasajeros'
import { beneficiosPack, cabinasDisponibles, clasesDeTarifa, claveCabina, tarifasDeCabina } from '../../utils/busqueda/tarifas'

const props = defineProps<{
  vueloIds: number[]
  pasajeros: PasajerosBusqueda
  seleccionada?: SeleccionTarifa | null
}>()

const emit = defineEmits<{
  seleccionar: [seleccion: SeleccionTarifa]
}>()

const tarifas = ref<TarifaItinerario[]>([])
const cargando = ref(true)
const error = ref('')
const cabina = ref('ECONOMY')
let consulta: AbortController | undefined

const cabinas = computed(() => cabinasDisponibles(tarifas.value))
const tarifasVisibles = computed(() => tarifasDeCabina(tarifas.value, cabina.value))
const cantidadPasajeros = computed(() => totalPasajeros(props.pasajeros))
const idGrupo = 'tarifas-' + props.vueloIds.join('-')

async function cargar() {
  consulta?.abort()
  const actual = new AbortController()
  consulta = actual
  cargando.value = true
  error.value = ''
  try {
    const respuesta = await consultarTarifas(props.vueloIds, props.pasajeros, actual.signal)
    if (actual.signal.aborted) return
    tarifas.value = respuesta.tarifas
    const primera = cabinas.value[0]
    if (primera && !cabinas.value.some(opcion => opcion.clave === cabina.value)) cabina.value = primera.clave
  } catch (causa) {
    if (actual.signal.aborted) return
    error.value = causa instanceof Error && !(causa instanceof TypeError)
      ? causa.message
      : 'No se pudieron cargar las tarifas.'
  } finally {
    if (!actual.signal.aborted) cargando.value = false
  }
}

function esSeleccionada(tarifa: TarifaItinerario) {
  const actual = props.seleccionada
  return !!actual && claveCabina(actual.tarifa) === claveCabina(tarifa)
    && actual.tarifa.pack.id === tarifa.pack.id
    && actual.vueloIds.join('-') === props.vueloIds.join('-')
}

function seleccionar(tarifa: TarifaItinerario) {
  emit('seleccionar', { vueloIds: [...props.vueloIds], clasesCabina: clasesDeTarifa(tarifa), tarifa })
}

const claveConsulta = computed(() => props.vueloIds.join('-') + '|' + props.pasajeros.cantidadAdultos
  + '-' + props.pasajeros.cantidadNinos + '-' + props.pasajeros.cantidadBebes)

watch(claveConsulta, cargar, { immediate: true })
onUnmounted(() => consulta?.abort())
</script>

<template>
  <section class="tarifas" :aria-labelledby="idGrupo">
    <h3 :id="idGrupo" class="solo-lectores">Tarifas disponibles</h3>

    <p v-if="cargando" class="tarifas__estado" role="status">Cargando tarifas…</p>

    <p v-else-if="error" class="tarifas__estado tarifas__estado--error" role="alert">
      {{ error }}
      <button class="boton-enlace" type="button" @click="cargar">Reintentar</button>
    </p>

    <p v-else-if="!cabinas.length" class="tarifas__estado">
      No quedan tarifas disponibles para {{ resumenPasajeros(pasajeros) }}.
    </p>

    <template v-else>
      <div v-if="cabinas.length > 1" class="tarifas__cabinas" role="group" aria-label="Clase de cabina">
        <button
          v-for="opcion in cabinas"
          :key="opcion.clave"
          type="button"
          :aria-pressed="cabina === opcion.clave"
          @click="cabina = opcion.clave"
        >
          {{ opcion.etiqueta }}
        </button>
      </div>
      <p v-else-if="cabina !== 'ECONOMY'" class="tarifas__cabina">Cabina {{ cabinas[0]?.etiqueta }}</p>

      <ul class="tarifas__columnas">
        <li
          v-for="tarifa in tarifasVisibles"
          :key="tarifa.pack.id"
          class="tarifa"
          :class="{ 'tarifa--seleccionada': esSeleccionada(tarifa) }"
        >
          <div class="tarifa__encabezado">
            <span class="tarifa__nombre">{{ tarifa.pack.nombre }}</span>
            <strong class="tarifa__precio">{{ precioClp(tarifa.precioPorPasajero) }}</strong>
            <span v-if="cantidadPasajeros > 1" class="tarifa__total">
              Total {{ cantidadPasajeros }} pasajeros: {{ precioClp(tarifa.precioTotalTarifas) }}
            </span>
          </div>

          <ul class="tarifa__beneficios" :aria-label="'Beneficios de ' + tarifa.pack.nombre">
            <li
              v-for="beneficio in beneficiosPack(tarifa.pack)"
              :key="beneficio.texto"
              :class="{ 'tarifa__beneficio--no': !beneficio.incluido }"
            >
              <span aria-hidden="true">{{ beneficio.incluido ? '✓' : '✕' }}</span>
              <span class="solo-lectores">{{ beneficio.incluido ? 'Incluye:' : 'No incluye:' }}</span>
              {{ beneficio.texto }}
            </li>
          </ul>

          <button
            type="button"
            class="tarifa__boton"
            :aria-pressed="esSeleccionada(tarifa)"
            :aria-label="'Seleccionar tarifa ' + tarifa.pack.nombre + ' por ' + precioClp(tarifa.precioPorPasajero) + ' por pasajero'"
            @click="seleccionar(tarifa)"
          >
            {{ esSeleccionada(tarifa) ? 'Seleccionada' : 'Seleccionar' }}
          </button>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.tarifas {
  border-top: 1px solid #e2e8f0;
}

.tarifas__estado {
  margin: 0;
  padding: 16px 24px;
  color: #4a5d78;
  font-size: 13px;
}

.tarifas__estado--error {
  color: #9d1830;
}

.tarifas__cabina {
  margin: 0;
  padding: 14px 20px 0;
  color: #0a2540;
  font-size: 12px;
  font-weight: 600;
}

.tarifas__cabinas {
  flex-wrap: wrap;
  display: flex;
  gap: 8px;
  padding: 14px 20px 0;
}

.tarifas__cabinas button {
  padding: 6px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
  color: #4a5d78;
  font-size: 12px;
  font-weight: 600;
}

.tarifas__cabinas button[aria-pressed='true'] {
  border-color: #005ce6;
  background: #005ce6;
  color: #ffffff;
}

.tarifas__columnas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
}

.tarifa {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  border-right: 1px solid #e2e8f0;
}

.tarifa:last-child {
  border-right: 0;
}

.tarifa--seleccionada {
  background: #f0f6ff;
}

.tarifa__encabezado {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.tarifa__nombre {
  color: #4a5d78;
  font-size: 12px;
  font-weight: 600;
}

.tarifa__precio {
  color: #0a2540;
  font-size: 20px;
  font-weight: 700;
}

.tarifa__total {
  color: #4a5d78;
  font-size: 11px;
}

.tarifa__beneficios {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  color: #4a5d78;
  font-size: 12px;
}

.tarifa__beneficios li {
  display: flex;
  gap: 8px;
}

.tarifa__beneficio--no {
  color: #8a9ab0;
}

.tarifa__boton {
  width: 100%;
  padding: 10px 0;
  border: 0;
  border-radius: 8px;
  background: #005ce6;
  color: #ffffff;
  font-size: 13px;
  font-weight: 700;
}

.tarifa__boton:hover {
  background: #00378a;
}

.tarifa__boton[aria-pressed='true'] {
  background: #00378a;
}

@media (max-width: 640px) {
  .tarifa {
    border-right: 0;
    border-bottom: 1px solid #e2e8f0;
  }

  .tarifa:last-child {
    border-bottom: 0;
  }
}
</style>
