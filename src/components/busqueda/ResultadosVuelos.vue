<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { FRANJAS_HORARIAS } from '../../constants/busqueda/filtros'
import { CLASES_CABINA } from '../../constants/busqueda/tarifas'
import type { Itinerario } from '../../types/busqueda/itinerarios'
import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'
import type { ClaseCabina } from '../../types/busqueda/tarifas'
import { duracion, fechaCorta, precioClp } from '../../utils/busqueda/formato'
import { etiquetaCabina, nombreVuelo, opcionesPorCabina, packsDeOpciones } from '../../utils/busqueda/tarifas'
import type { OpcionVuelo } from '../../utils/busqueda/tarifas'
import ComparacionVuelos from './ComparacionVuelos.vue'
import IconoBusqueda from './IconoBusqueda.vue'
import TarjetaVuelo from './TarjetaVuelo.vue'
import './resultados.css'

const props = defineProps<{
  vuelos: Itinerario[]
  pasajeros: PasajerosBusqueda
  fecha: string
  origen: string
  destino: string
  vuelta: boolean
}>()
const cabina = defineModel<ClaseCabina>('cabina', { required: true })
const emit = defineEmits<{ modificar: [], seleccionar: [opcion: OpcionVuelo] }>()
const orden = ref('precio')
const escalas = ref([0, 1])
const franjas = ref(FRANJAS_HORARIAS.map(f => f.valor))
const seleccionados = ref<string[]>([])
const comparando = ref(false)
const visibles = ref(3)
const contenedor = ref<HTMLElement>()
const botonComparar = ref<HTMLButtonElement>()
let posicion = 0
const opciones = computed(() => opcionesPorCabina(props.vuelos, cabina.value))
const packs = computed(() => packsDeOpciones(opciones.value))
const hayTarifas = computed(() => props.vuelos.some(vuelo => vuelo.tarifas.length > 0))
const tope = computed(() => {
  const precios = opciones.value.flatMap(o => o.tarifas.map(t => t.precioPorPasajero))
  return Math.ceil(Math.max(1000, ...precios) / 1000) * 1000
})
const limite = ref(tope.value)
const duraciones = computed(() => {
  const minutos = opciones.value.map(o => o.vuelo.duracionTotalMinutos)
  if (!minutos.length) return { minimo: 0, maximo: 30 }
  return { minimo: Math.floor(Math.min(...minutos) / 30) * 30, maximo: Math.ceil(Math.max(...minutos) / 30) * 30 }
})
const duracionMaxima = ref(duraciones.value.maximo)
function enFranja(horarioSalida: string) {
  const hora = Number(horarioSalida.slice(11, 13))
  return FRANJAS_HORARIAS.some(f => franjas.value.includes(f.valor) && hora >= f.desde && hora < f.hasta)
}
const filtradas = computed(() => {
  const lista = opciones.value.filter(o => escalas.value.includes(o.vuelo.cantidadEscalas)
    && o.tarifa.precioPorPasajero <= limite.value
    && enFranja(o.vuelo.horarioSalida)
    && o.vuelo.duracionTotalMinutos <= duracionMaxima.value)
  return lista.sort((a, b) => {
    const horario = a.vuelo.horarioSalida.localeCompare(b.vuelo.horarioSalida)
    const precio = a.tarifa.precioPorPasajero - b.tarifa.precioPorPasajero
    switch (orden.value) {
      case 'horario': return horario || precio
      case 'escalas': return a.vuelo.cantidadEscalas - b.vuelo.cantidadEscalas || precio || horario
      case 'duracion': return a.vuelo.duracionTotalMinutos - b.vuelo.duracionTotalMinutos || precio
      case 'mayor': return -precio || horario
      default: return precio || horario
    }
  })
})
const marcadas = computed(() => seleccionados.value
  .map(id => filtradas.value.find(o => o.id === id))
  .filter(o => o !== undefined))
function restablecer() {
  escalas.value = [0, 1]
  franjas.value = FRANJAS_HORARIAS.map(f => f.valor)
  limite.value = tope.value
  duracionMaxima.value = duraciones.value.maximo
}
watch(cabina, () => {
  seleccionados.value = []
  restablecer()
})
watch(filtradas, () => {
  visibles.value = 3
  seleccionados.value = marcadas.value.map(o => o.id)
})

async function comparar() {
  posicion = window.scrollY
  comparando.value = true
  await nextTick()
  contenedor.value?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

async function volver() {
  comparando.value = false
  await nextTick()
  botonComparar.value?.focus({ preventScroll: true })
  window.scrollTo(0, posicion)
}
</script>

<template>
  <section ref="contenedor" class="resultados" tabindex="-1" aria-label="Resultados de búsqueda">
    <ComparacionVuelos v-if="comparando" :opciones="marcadas" @volver="volver"
      @seleccionar="emit('seleccionar', $event)" />
    <div v-else-if="!hayTarifas" role="status" class="sin-resultados">
      <span><IconoBusqueda nombre="avion" /></span>
      <h1>No encontramos vuelos para esta búsqueda</h1>
      <p v-if="vuelta">No hay regresos disponibles después de la llegada del vuelo de ida. Cambia la ida o prueba con otra fecha.</p>
      <p v-else>No hay alternativas disponibles para la ruta y fecha ingresadas. Prueba con otras fechas o revisa el destino.</p>
      <button type="button" class="boton-primario" @click="emit('modificar')">
        Modificar búsqueda <IconoBusqueda nombre="flecha" />
      </button>
    </div>
    <template v-else>
      <div class="encabezado">
        <div>
          <h1>Elige tu vuelo de {{ vuelta ? 'vuelta' : 'ida' }}</h1>
          <p role="status">{{ filtradas.length }} {{ filtradas.length === 1 ? 'vuelo encontrado' : 'vuelos encontrados' }}
            · {{ fechaCorta(fecha) }} · {{ origen }} → {{ destino }}</p>
        </div>
        <small>Precios por persona, tasas incluidas</small>
      </div>
      <div class="listado">
        <aside class="filtros" aria-label="Ordenar y filtrar">
          <h2>Ordenar y filtrar</h2>
          <label class="campo">Ordenar por
            <select v-model="orden">
              <option value="precio">Precio menor a mayor</option>
              <option value="mayor">Precio mayor a menor</option>
              <option value="horario">Horario de salida</option>
              <option value="escalas">Menos escalas</option>
              <option value="duracion">Menor duración</option>
            </select>
          </label>
          <fieldset>
            <legend>Escalas</legend>
            <label><input v-model="escalas" type="checkbox" :value="0" />Directo</label>
            <label><input v-model="escalas" type="checkbox" :value="1" />1 conexión</label>
          </fieldset>
          <fieldset>
            <legend>Horario de salida</legend>
            <label v-for="{ valor, etiqueta } in FRANJAS_HORARIAS" :key="valor">
              <input v-model="franjas" type="checkbox" :value="valor" />{{ etiqueta }}
            </label>
          </fieldset>
          <label class="rango">Precio máximo
            <input v-model.number="limite" type="range" min="0" :max="tope" step="1000"
              :aria-valuetext="precioClp(limite)" aria-label="Precio máximo" />
            <span>Hasta {{ precioClp(limite) }}</span>
          </label>
          <label class="rango">Duración máxima
            <input v-model.number="duracionMaxima" type="range" :min="duraciones.minimo" :max="duraciones.maximo"
              step="30" :aria-valuetext="duracion(duracionMaxima)" aria-label="Duración máxima" />
            <span>Hasta {{ duracion(duracionMaxima) }}</span>
          </label>
          <fieldset>
            <legend>Clase de cabina</legend>
            <label v-for="{ clase, etiqueta } in CLASES_CABINA" :key="clase">
              <input v-model="cabina" type="radio" name="cabina" :value="clase" />{{ etiqueta }}
            </label>
          </fieldset>
        </aside>
        <div class="alternativas">
          <ul v-if="filtradas.length" class="resultados__lista" aria-label="Alternativas de vuelo">
            <TarjetaVuelo v-for="opcion in filtradas.slice(0, visibles)" :key="opcion.id"
              v-model="seleccionados" :opcion="opcion" :packs="packs" :pasajeros="pasajeros" :cabina-actual="cabina"
              :limite="limite" :bloqueado="marcadas.length === 2"
              @elegir-cabina="cabina = $event" @seleccionar="emit('seleccionar', $event)" />
          </ul>
          <div v-else-if="!opciones.length" class="sin-filtros" role="status">
            <h2>No hay vuelos disponibles en {{ etiquetaCabina(cabina) }}</h2>
            <p>Elige otra clase de cabina para ver las alternativas.</p>
          </div>
          <div v-else class="sin-filtros" role="status">
            <h2>No hay vuelos con estos filtros</h2>
            <button type="button" class="boton-enlace" @click="restablecer">Limpiar filtros</button>
          </div>
          <div v-if="marcadas.length" class="barra-comparar">
            <div role="status">
              <strong>{{ marcadas.length === 1 ? '1 vuelo seleccionado' : '2 vuelos seleccionados' }}</strong>
              <span>{{ marcadas.map(o => nombreVuelo(o.vuelo)).join(' · ') }}</span>
            </div>
            <button type="button" class="boton-enlace" @click="seleccionados = []">Limpiar</button>
            <button ref="botonComparar" class="boton-primario" type="button" :disabled="marcadas.length !== 2"
              @click="comparar">{{ marcadas.length === 2 ? 'Comparar alternativas' : 'Elige otro vuelo' }}</button>
          </div>
          <button v-if="filtradas.length > visibles" class="boton-secundario mas" type="button" @click="visibles += 6">
            Ver más vuelos <IconoBusqueda nombre="chevron" />
          </button>
        </div>
      </div>
    </template>
  </section>
</template>
