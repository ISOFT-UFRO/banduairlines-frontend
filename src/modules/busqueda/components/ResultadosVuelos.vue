<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AlternativaVuelo } from '../services/vuelos'
import type { PasajerosBusqueda } from '../types/pasajeros'
import type { SeleccionTarifa } from '../types/tarifas'
import { duracion, escalas, fechaDeViaje, horaLocal, precioClp } from '../utils/formato'
import IconoBusqueda from './IconoBusqueda.vue'
import TarifasVuelo from './TarifasVuelo.vue'

const props = defineProps<{
  vuelos: AlternativaVuelo[]
  fecha: string
  pasajeros: PasajerosBusqueda
  seleccionTarifa?: SeleccionTarifa | null
}>()

const emit = defineEmits<{
  seleccionarTarifa: [seleccion: SeleccionTarifa]
}>()

const criterios = [
  { id: 'precio', etiqueta: 'Menor precio', icono: 'moneda' },
  { id: 'horario', etiqueta: 'Horario de salida', icono: 'reloj' },
  { id: 'escalas', etiqueta: 'Menos escalas', icono: 'escalas' },
] as const
const orden = ref<(typeof criterios)[number]['id']>('precio')
const clavesSeleccionadas = ref<string[]>([])
const dialogoComparacion = ref<HTMLDialogElement>()

function claveVuelo(vuelo: AlternativaVuelo) {
  return vuelo.tramos.map(tramo => tramo.id).join('-')
}

function codigosVuelo(vuelo: AlternativaVuelo) {
  return vuelo.tramos.map(tramo => tramo.codigoVuelo).join(' / ')
}

const vuelosSeleccionados = computed(() => clavesSeleccionadas.value
  .map(clave => props.vuelos.find(vuelo => claveVuelo(vuelo) === clave))
  .filter(vuelo => vuelo !== undefined))

function porHorario(a: AlternativaVuelo, b: AlternativaVuelo) {
  return a.salidaProgramada.localeCompare(b.salidaProgramada)
}

const vuelosOrdenados = computed(() => [...props.vuelos].sort((a, b) => {
  if (orden.value === 'precio') return a.precioDesde - b.precioDesde || porHorario(a, b)
  if (orden.value === 'escalas') return a.cantidadEscalas - b.cantidadEscalas || porHorario(a, b)
  return porHorario(a, b)
}))
</script>

<template>
  <div v-if="vuelos.length" class="resultados">
    <div class="resultados__barra">
      <p role="status">
        <strong>{{ vuelos.length }} {{ vuelos.length === 1 ? 'alternativa' : 'alternativas' }}</strong>
        <span> · {{ fechaDeViaje(fecha) }}</span>
      </p>
      <fieldset class="orden">
        <legend class="solo-lectores">Ordenar alternativas por</legend>
        <label v-for="criterio in criterios" :key="criterio.id" class="orden__opcion">
          <input v-model="orden" type="radio" name="orden-vuelos" :value="criterio.id" />
          <span><IconoBusqueda :nombre="criterio.icono" />{{ criterio.etiqueta }}</span>
        </label>
      </fieldset>
    </div>

    <div v-if="vuelos.length > 1" class="comparacion-vuelos">
      <div>
        <strong>Comparar alternativas</strong>
        <p id="seleccion-comparacion" role="status">
          {{ vuelosSeleccionados.length === 2
            ? '2 de 2 seleccionados. Desmarca uno para cambiarlo.'
            : vuelosSeleccionados.length + ' de 2 seleccionados. Marca dos vuelos de la lista.' }}
        </p>
      </div>
      <button type="button" class="boton-primario" aria-haspopup="dialog"
        :disabled="vuelosSeleccionados.length !== 2" @click="dialogoComparacion?.showModal()">
        Comparar vuelos
      </button>
    </div>

    <ul class="resultados__lista" aria-label="Alternativas de vuelo">
      <li v-for="vuelo in vuelosOrdenados" :key="claveVuelo(vuelo)"
        class="itinerario" :class="{ 'itinerario--seleccionado': clavesSeleccionadas.includes(claveVuelo(vuelo)) }">
        <div class="itinerario__resumen">
          <div class="itinerario__salida">
            <time :datetime="vuelo.salidaProgramada">{{ horaLocal(vuelo.salidaProgramada) }}</time>
            <span>{{ vuelo.tramos[0]?.origen.codigoIata }}</span>
          </div>
          <div class="itinerario__trayecto">
            <span>{{ duracion(vuelo.duracionTotalMin) }}</span>
            <div class="itinerario__linea"><IconoBusqueda nombre="avion" /></div>
            <strong :class="{ 'itinerario__directo': vuelo.cantidadEscalas === 0 }">
              {{ escalas(vuelo.cantidadEscalas) }}
            </strong>
          </div>
          <div class="itinerario__llegada">
            <time :datetime="vuelo.llegadaProgramada">{{ horaLocal(vuelo.llegadaProgramada) }}</time>
            <span>{{ vuelo.tramos.at(-1)?.destino.codigoIata }}</span>
            <small v-if="vuelo.llegadaProgramada.slice(0, 10) !== vuelo.salidaProgramada.slice(0, 10)">
              {{ fechaDeViaje(vuelo.llegadaProgramada.slice(0, 10)) }}
            </small>
          </div>
          <div class="itinerario__precio">
            <span>Desde</span>
            <strong>{{ precioClp(vuelo.precioDesde) }} <small>CLP</small></strong>
          </div>
        </div>
        <label v-if="vuelos.length > 1" class="itinerario__seleccion">
          <input v-model="clavesSeleccionadas" type="checkbox" :value="claveVuelo(vuelo)"
            :aria-label="'Seleccionar ' + codigosVuelo(vuelo) + ' para comparar'"
            :disabled="clavesSeleccionadas.length >= 2 && !clavesSeleccionadas.includes(claveVuelo(vuelo))" />
          Seleccionar para comparar
        </label>
        <details class="itinerario__detalle">
          <summary>Ver itinerario <IconoBusqueda nombre="chevron" /></summary>
          <ol>
            <li v-for="tramo in vuelo.tramos" :key="tramo.id">
              <strong>{{ tramo.codigoVuelo }}</strong>
              <span>
                {{ tramo.origen.ciudad }} ({{ tramo.origen.codigoIata }})
                → {{ tramo.destino.ciudad }} ({{ tramo.destino.codigoIata }})
              </span>
              <span>
                <time :datetime="tramo.salidaProgramada">
                  {{ horaLocal(tramo.salidaProgramada) }}
                  <template v-if="tramo.salidaProgramada.slice(0, 10) !== fecha">
                    ({{ fechaDeViaje(tramo.salidaProgramada.slice(0, 10)) }})
                  </template>
                </time>
                –
                <time :datetime="tramo.llegadaProgramada">
                  {{ horaLocal(tramo.llegadaProgramada) }}
                  <template v-if="tramo.llegadaProgramada.slice(0, 10) !== tramo.salidaProgramada.slice(0, 10)">
                    ({{ fechaDeViaje(tramo.llegadaProgramada.slice(0, 10)) }})
                  </template>
                </time>
              </span>
            </li>
          </ol>
        </details>

        <TarifasVuelo
          :vuelo-ids="vuelo.tramos.map(tramo => tramo.id)"
          :pasajeros="pasajeros"
          :seleccionada="seleccionTarifa"
          @seleccionar="emit('seleccionarTarifa', $event)"
        />
      </li>
    </ul>

    <dialog ref="dialogoComparacion" class="dialogo-comparacion" aria-labelledby="titulo-comparacion">
      <div class="dialogo-comparacion__cabecera">
        <h3 id="titulo-comparacion">Comparar vuelos</h3>
        <button type="button" class="boton-primario" autofocus @click="dialogoComparacion?.close()">Cerrar</button>
      </div>
      <table class="dialogo-comparacion__tabla">
        <thead>
          <tr>
            <th scope="col">Detalle</th>
            <th v-for="vuelo in vuelosSeleccionados" :key="claveVuelo(vuelo)" scope="col">
              {{ codigosVuelo(vuelo) }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Precio desde</th>
            <td v-for="vuelo in vuelosSeleccionados" :key="claveVuelo(vuelo)">
              <strong>{{ precioClp(vuelo.precioDesde) }}</strong> <small>CLP</small>
            </td>
          </tr>
          <tr>
            <th scope="row">Salida</th>
            <td v-for="vuelo in vuelosSeleccionados" :key="claveVuelo(vuelo)">
              <time :datetime="vuelo.salidaProgramada">{{ horaLocal(vuelo.salidaProgramada) }}</time>
              <small>{{ vuelo.tramos[0]?.origen.codigoIata }}</small>
            </td>
          </tr>
          <tr>
            <th scope="row">Llegada</th>
            <td v-for="vuelo in vuelosSeleccionados" :key="claveVuelo(vuelo)">
              <time :datetime="vuelo.llegadaProgramada">{{ horaLocal(vuelo.llegadaProgramada) }}</time>
              <small>{{ vuelo.tramos.at(-1)?.destino.codigoIata }}</small>
              <small v-if="vuelo.salidaProgramada.slice(0, 10) !== vuelo.llegadaProgramada.slice(0, 10)"
                class="dialogo-comparacion__extra">{{ fechaDeViaje(vuelo.llegadaProgramada.slice(0, 10)) }}</small>
            </td>
          </tr>
          <tr>
            <th scope="row">Escalas</th>
            <td v-for="vuelo in vuelosSeleccionados" :key="claveVuelo(vuelo)">
              {{ escalas(vuelo.cantidadEscalas) }}
              <small v-if="vuelo.cantidadEscalas" class="dialogo-comparacion__extra">
                {{ vuelo.tramos.slice(0, -1).map(tramo => tramo.destino.ciudad).join(', ') }}
              </small>
            </td>
          </tr>
          <tr>
            <th scope="row">Duración</th>
            <td v-for="vuelo in vuelosSeleccionados" :key="claveVuelo(vuelo)">
              {{ duracion(vuelo.duracionTotalMin) }}
            </td>
          </tr>
        </tbody>
      </table>
    </dialog>
  </div>
  <div v-else class="estado-resultados" role="status">
    <span class="estado-resultados__icono"><IconoBusqueda nombre="buscar" /></span>
    <h3>No encontramos vuelos</h3>
    <p>No hay alternativas para {{ fechaDeViaje(fecha) }}. Prueba otra fecha o cambia la ruta.</p>
    <a href="#buscar-vuelos">Modificar búsqueda <IconoBusqueda nombre="flecha" /></a>
  </div>
</template>
