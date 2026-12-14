<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import CabeceraBusqueda from '../components/CabeceraBusqueda.vue'
import IconoBusqueda from '../components/IconoBusqueda.vue'
import ResultadosVuelos from '../components/ResultadosVuelos.vue'
import SelectorPasajeros from '../components/SelectorPasajeros.vue'
import { PASAJEROS_INICIALES } from '../constants/pasajeros'
import { buscarAlternativas, listarAeropuertos } from '../services/vuelos'
import type { PasajerosBusqueda } from '../types/pasajeros'
import type { SeleccionTarifa } from '../types/tarifas'
import { errorPasajeros, resumenPasajeros, totalPasajeros } from '../utils/pasajeros'
import type { Aeropuerto, AlternativaVuelo } from '../services/vuelos'
import { diaDeViaje, fechaDeViaje, precioClp } from '../utils/formato'
import './busqueda.css'

type Tramo = 'ida' | 'regreso'

interface Busqueda {
  origen: Aeropuerto
  destino: Aeropuerto
  ida: string
  regreso: string | null
  pasajeros: PasajerosBusqueda
  vuelosIda: AlternativaVuelo[]
  vuelosRegreso: AlternativaVuelo[]
}

const destinos = [
  { iata: 'SCL', ciudad: 'Santiago', region: 'Región Metropolitana', foto: 'santiago' },
  { iata: 'PMC', ciudad: 'Puerto Montt', region: 'Los Lagos', foto: 'puerto-montt' },
  { iata: 'BBA', ciudad: 'Balmaceda', region: 'Aysén', foto: 'balmaceda' },
  { iata: 'PUQ', ciudad: 'Punta Arenas', region: 'Magallanes', foto: 'punta-arenas' },
]

const aeropuertos = ref<Aeropuerto[]>([])
const cargandoAeropuertos = ref(true)
const errorAeropuertos = ref('')
const origenId = ref<number | ''>('')
const destinoId = ref<number | ''>('')
const tipoViaje = ref<'solo-ida' | 'ida-regreso'>('solo-ida')
const fechaRecomendaciones = diaDeViaje(2)
const fechaIda = ref(fechaRecomendaciones)
const fechaRegreso = ref('')
const pasajeros = ref({ ...PASAJEROS_INICIALES })
const precios = ref<Record<string, number>>({})
const buscando = ref(false)
const errorBusqueda = ref('')
const busqueda = ref<Busqueda | null>(null)
const tramoActivo = ref<Tramo>('ida')
const seleccionTarifas = ref<Partial<Record<Tramo, SeleccionTarifa>>>({})
const popupPasajeros = ref<HTMLDetailsElement>()
const tituloResultados = ref<HTMLElement>()
let catalogo: AbortController | undefined
let consulta: AbortController | undefined

const destinoPorId = (id: number | '') => aeropuertos.value.find(aeropuerto => aeropuerto.id === id)
const aeropuertoPorIata = (iata: string) => aeropuertos.value.find(a => a.codigoIata === iata)
const aeropuertosDisponibles = computed(() => aeropuertos.value.length >= 2)
const origenRecomendado = computed(() => aeropuertoPorIata('ZCO'))
const etiquetaPasajeros = computed(() => {
  const tipos = [pasajeros.value.cantidadAdultos, pasajeros.value.cantidadNinos, pasajeros.value.cantidadBebes]
  if (tipos.filter(cantidad => cantidad > 0).length === 1) return resumenPasajeros(pasajeros.value).toUpperCase()
  return totalPasajeros(pasajeros.value) + ' PASAJEROS'
})
const descripcionPasajeros = computed(() => {
  const total = totalPasajeros(pasajeros.value)
  return (total === 1 ? '1 pasajero' : total + ' pasajeros') + ': ' + resumenPasajeros(pasajeros.value)
})

function mensajeError(error: unknown) {
  if (error instanceof Error && !(error instanceof TypeError)) return error.message
  return 'No se pudo conectar con el servicio de vuelos. Intenta nuevamente.'
}

async function cargarAeropuertos() {
  catalogo?.abort()
  const actual = new AbortController()
  catalogo = actual
  cargandoAeropuertos.value = true
  errorAeropuertos.value = ''
  try {
    aeropuertos.value = await listarAeropuertos(actual.signal)
    if (actual.signal.aborted) return
    if (!aeropuertosDisponibles.value) {
      errorAeropuertos.value = 'Todavía no hay suficientes aeropuertos para buscar vuelos.'
      return
    }
    const origen = origenRecomendado.value ?? aeropuertoPorIata('SCL') ?? aeropuertos.value[0]
    if (!origenId.value && origen) origenId.value = origen.id
    if (!destinoId.value) {
      const preferido = aeropuertoPorIata(origen?.codigoIata === 'SCL' ? 'PMC' : 'SCL')
      destinoId.value = preferido?.id ?? aeropuertos.value.find(a => a.id !== origenId.value)?.id ?? ''
    }
    const partida = origenRecomendado.value
    if (!partida) return
    void Promise.allSettled(destinos.map(async destino => {
      const llegada = aeropuertoPorIata(destino.iata)
      if (!llegada) return
      const vuelos = await buscarAlternativas({
        origenId: partida.id,
        destinoId: llegada.id,
        fecha: fechaRecomendaciones,
        pasajeros: PASAJEROS_INICIALES,
      }, actual.signal)
      if (!actual.signal.aborted && vuelos.length) {
        precios.value[destino.iata] = Math.min(...vuelos.map(vuelo => vuelo.precioDesde))
      }
    }))
  } catch (error) {
    if (!actual.signal.aborted) errorAeropuertos.value = mensajeError(error)
  } finally {
    if (!actual.signal.aborted) cargandoAeropuertos.value = false
  }
}

function intercambiarAeropuertos() {
  const origen = origenId.value
  origenId.value = destinoId.value
  destinoId.value = origen
  errorBusqueda.value = ''
}

function cerrarPasajeros(devolverFoco = false) {
  if (!popupPasajeros.value?.open) return
  popupPasajeros.value.open = false
  if (devolverFoco) popupPasajeros.value.querySelector('summary')?.focus()
}

function cerrarPasajerosFuera(evento: PointerEvent) {
  if (evento.target instanceof Node && !popupPasajeros.value?.contains(evento.target)) {
    cerrarPasajeros()
  }
}

function limpiarResultados() {
  consulta?.abort()
  cerrarPasajeros()
  buscando.value = false
  errorBusqueda.value = ''
  busqueda.value = null
  tramoActivo.value = 'ida'
  seleccionTarifas.value = {}
}

async function buscar() {
  const origen = destinoPorId(origenId.value)
  const destino = destinoPorId(destinoId.value)
  const ida = fechaIda.value
  const regreso = tipoViaje.value === 'ida-regreso' ? fechaRegreso.value : null
  const hoy = diaDeViaje()

  if (!origen || !destino) {
    errorBusqueda.value = 'Selecciona el origen y el destino de tu viaje.'
    return
  }
  if (origen.id === destino.id) {
    errorBusqueda.value = 'El origen y el destino deben ser distintos.'
    return
  }
  if (!ida || ida < hoy) {
    errorBusqueda.value = 'Elige una fecha de ida desde hoy en adelante.'
    return
  }
  if (regreso !== null && (!regreso || regreso < ida)) {
    errorBusqueda.value = 'Elige una fecha de regreso igual o posterior a la ida.'
    return
  }

  const errorGrupo = errorPasajeros(pasajeros.value)
  if (errorGrupo) {
    errorBusqueda.value = errorGrupo
    return
  }

  limpiarResultados()
  const actual = new AbortController()
  consulta = actual
  buscando.value = true

  const grupo = { ...pasajeros.value }
  try {
    const [vuelosIda, vuelosRegreso] = await Promise.all([
      buscarAlternativas({ origenId: origen.id, destinoId: destino.id, fecha: ida, pasajeros: grupo }, actual.signal),
      regreso ? buscarAlternativas({
        origenId: destino.id,
        destinoId: origen.id,
        fecha: regreso,
        pasajeros: grupo,
      }, actual.signal) : Promise.resolve([]),
    ])
    if (actual.signal.aborted) return
    busqueda.value = { origen, destino, ida, regreso, pasajeros: grupo, vuelosIda, vuelosRegreso }
    await nextTick()
    tituloResultados.value?.focus({ preventScroll: true })
    tituloResultados.value?.scrollIntoView({ block: 'start' })
  } catch (error) {
    if (!actual.signal.aborted) errorBusqueda.value = mensajeError(error)
  } finally {
    if (!actual.signal.aborted) buscando.value = false
  }
}

function verDestino(iata: string) {
  const llegada = aeropuertoPorIata(iata)
  if (!llegada || buscando.value) return
  const partida = origenRecomendado.value ?? destinoPorId(origenId.value)
  origenId.value = partida && partida.id !== llegada.id
    ? partida.id
    : aeropuertos.value.find(a => a.id !== llegada.id)?.id ?? ''
  destinoId.value = llegada.id
  tipoViaje.value = 'solo-ida'
  fechaIda.value = fechaRecomendaciones
  void buscar()
}

onMounted(() => {
  document.addEventListener('pointerdown', cerrarPasajerosFuera)
  void cargarAeropuertos()
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', cerrarPasajerosFuera)
  catalogo?.abort()
  consulta?.abort()
})
</script>

<template>
  <CabeceraBusqueda @volver-al-buscador="limpiarResultados" />

  <main>
    <section class="portada" aria-labelledby="portada-titulo">
      <div class="contenedor portada__contenido">
        <p class="portada__categoria">Vuelos nacionales</p>
        <h1 id="portada-titulo">Tu próximo vuelo,<br />más cerca.</h1>
        <p class="portada__descripcion">Busca y compara vuelos para descubrir Chile.</p>
      </div>
    </section>

    <div class="contenedor viaje">
      <form id="buscar-vuelos" class="formulario-vuelos" aria-label="Buscar vuelos"
        novalidate @submit.prevent="buscar" @input="errorBusqueda = ''">
        <fieldset class="tipo-viaje">
          <legend class="solo-lectores">Tipo de viaje</legend>
          <label>
            <input v-model="tipoViaje" type="radio" name="tipo-viaje" value="solo-ida" />
            Solo ida
          </label>
          <label>
            <input v-model="tipoViaje" type="radio" name="tipo-viaje" value="ida-regreso" />
            Ida y vuelta
          </label>
        </fieldset>

        <div class="formulario-vuelos__campos" :class="{ 'formulario-vuelos__campos--regreso': tipoViaje === 'ida-regreso' }">
          <label class="campo-vuelo">
            <IconoBusqueda nombre="origen" />
            <span class="campo-vuelo__contenido">
              <span id="etiqueta-origen" class="campo-vuelo__etiqueta">Origen</span>
              <select v-model="origenId" aria-labelledby="etiqueta-origen" required :disabled="!aeropuertosDisponibles">
                <option value="" disabled>Elige una ciudad</option>
                <option v-for="aeropuerto in aeropuertos" :key="aeropuerto.id" :value="aeropuerto.id">
                  {{ aeropuerto.ciudad }} ({{ aeropuerto.codigoIata }})
                </option>
              </select>
            </span>
            <IconoBusqueda nombre="chevron" class="campo-vuelo__chevron" />
          </label>

          <button class="cambiar-ruta" type="button" aria-label="Intercambiar origen y destino"
            title="Intercambiar origen y destino" :disabled="!aeropuertosDisponibles" @click="intercambiarAeropuertos">
            <IconoBusqueda nombre="cambiar" />
          </button>

          <label class="campo-vuelo">
            <IconoBusqueda nombre="destino" />
            <span class="campo-vuelo__contenido">
              <span id="etiqueta-destino" class="campo-vuelo__etiqueta">Destino</span>
              <select v-model="destinoId" aria-labelledby="etiqueta-destino" required :disabled="!aeropuertosDisponibles">
                <option value="" disabled>Elige una ciudad</option>
                <option v-for="aeropuerto in aeropuertos" :key="aeropuerto.id" :value="aeropuerto.id">
                  {{ aeropuerto.ciudad }} ({{ aeropuerto.codigoIata }})
                </option>
              </select>
            </span>
            <IconoBusqueda nombre="chevron" class="campo-vuelo__chevron" />
          </label>

          <div class="campos-fechas">
            <label class="campo-vuelo campo-vuelo--fecha">
              <IconoBusqueda nombre="calendario" />
              <span class="campo-vuelo__contenido">
                <span class="campo-vuelo__etiqueta">Fecha de ida</span>
                <input v-model="fechaIda" type="date" required :min="diaDeViaje()" />
              </span>
            </label>
            <label v-if="tipoViaje === 'ida-regreso'" class="campo-vuelo campo-vuelo--fecha">
              <IconoBusqueda nombre="calendario" />
              <span class="campo-vuelo__contenido">
                <span class="campo-vuelo__etiqueta">Regreso</span>
                <input v-model="fechaRegreso" type="date" required :min="fechaIda || diaDeViaje()" />
              </span>
            </label>
          </div>

          <details ref="popupPasajeros" class="pasajeros" @keydown.esc.stop.prevent="cerrarPasajeros(true)">
            <summary class="campo-vuelo">
              <IconoBusqueda nombre="personas" />
              <span class="campo-vuelo__contenido">
                <span class="campo-vuelo__etiqueta">Pasajeros</span>
                <strong :title="descripcionPasajeros">{{ etiquetaPasajeros }}</strong>
              </span>
              <IconoBusqueda nombre="chevron" class="campo-vuelo__chevron" />
            </summary>
            <div class="pasajeros__panel">
              <SelectorPasajeros v-model="pasajeros" />
              <button class="boton-primario" type="button" @click="cerrarPasajeros(true)">Listo</button>
            </div>
          </details>

          <button type="submit" class="boton-primario formulario-vuelos__buscar"
            :disabled="!aeropuertosDisponibles || buscando">
            <IconoBusqueda nombre="buscar" />
            {{ buscando ? 'Buscando…' : 'Buscar vuelos' }}
          </button>
        </div>

        <p v-if="cargandoAeropuertos" class="formulario-vuelos__aviso" role="status">Cargando aeropuertos…</p>
        <p v-else-if="errorAeropuertos" class="formulario-vuelos__aviso formulario-vuelos__aviso--error" role="alert">
          {{ errorAeropuertos }}
          <button class="boton-enlace" type="button" @click="cargarAeropuertos">Reintentar</button>
        </p>
        <p v-if="errorBusqueda" class="formulario-vuelos__aviso formulario-vuelos__aviso--error" role="alert">
          {{ errorBusqueda }}
        </p>
        <span v-if="buscando" class="solo-lectores" role="status">Buscando alternativas de vuelo.</span>
      </form>

      <section v-if="busqueda" class="seccion-resultados" aria-labelledby="titulo-resultados">
        <div class="seccion-resultados__cabecera">
          <div>
            <p class="seccion-etiqueta">Resultados de tu búsqueda</p>
            <h2 id="titulo-resultados" ref="tituloResultados" tabindex="-1">
              {{ busqueda.origen.ciudad }} <span class="solo-lectores">a</span>
              <IconoBusqueda nombre="flecha" /> {{ busqueda.destino.ciudad }}
            </h2>
            <p>{{ fechaDeViaje(busqueda.ida) }} · {{ resumenPasajeros(busqueda.pasajeros) }}</p>
          </div>
          <div v-if="busqueda.regreso" class="selector-tramo" role="group" aria-label="Tramo del viaje">
            <button type="button" :aria-pressed="tramoActivo === 'ida'" @click="tramoActivo = 'ida'">Ida</button>
            <button type="button" :aria-pressed="tramoActivo === 'regreso'" @click="tramoActivo = 'regreso'">Regreso</button>
          </div>
        </div>
        <ResultadosVuelos
          :key="tramoActivo"
          :vuelos="tramoActivo === 'regreso' ? busqueda.vuelosRegreso : busqueda.vuelosIda"
          :fecha="tramoActivo === 'regreso' && busqueda.regreso ? busqueda.regreso : busqueda.ida"
          :pasajeros="busqueda.pasajeros"
          :seleccion-tarifa="seleccionTarifas[tramoActivo]"
          @seleccionar-tarifa="seleccionTarifas[tramoActivo] = $event"
        />
        <p v-if="seleccionTarifas[tramoActivo]" class="seleccion-tarifa" role="status">
          Tarifa {{ seleccionTarifas[tramoActivo]!.tarifa.pack.nombre }} seleccionada para el vuelo de
          {{ tramoActivo === 'regreso' ? 'regreso' : 'ida' }} ·
          {{ precioClp(seleccionTarifas[tramoActivo]!.tarifa.precioTotalTarifas) }} en total
        </p>
      </section>

      <section id="destinos" class="destinos" aria-labelledby="destinos-titulo">
        <h2 id="destinos-titulo">Vuelos recomendados</h2>
        <p v-if="origenRecomendado">
          Escapadas desde {{ origenRecomendado.ciudad }} para el {{ fechaDeViaje(fechaRecomendaciones) }}.
        </p>
        <p v-else>Explora destinos para tu próximo viaje por Chile.</p>
        <div class="destinos__cuadricula">
          <article v-for="destino in destinos" :key="destino.iata" class="destino">
            <div class="destino__foto" :class="'destino__foto--' + destino.foto" aria-hidden="true"></div>
            <div class="destino__contenido">
              <p class="destino__region">{{ destino.region }}</p>
              <h3>{{ destino.ciudad }}</h3>
              <div class="destino__pie">
                <div v-if="precios[destino.iata] !== undefined" class="destino__tarifa">
                  <span>Desde · por adulto</span>
                  <strong>{{ precioClp(precios[destino.iata]!) }} <small>CLP</small></strong>
                </div>
                <button v-if="aeropuertoPorIata(destino.iata)" type="button" :disabled="buscando"
                  :aria-label="'Ver vuelos a ' + destino.ciudad" @click="verDestino(destino.iata)">
                  Ver vuelos <IconoBusqueda nombre="flecha" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  </main>

  <footer class="pie-pagina">
    <div class="contenedor pie-pagina__contenido">
      <a class="marca" href="#" aria-label="Inicio de BanduAirlines">
        <img src="/busqueda/logo-banduairlines.png" alt="BanduAirlines" width="260" height="73" />
      </a>
      <p>Proyecto de Ingeniería de Software · Universidad de La Frontera</p>
    </div>
  </footer>
</template>
