<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import CabeceraBusqueda from '../../components/busqueda/CabeceraBusqueda.vue'
import FormularioVuelos from '../../components/busqueda/FormularioVuelos.vue'
import IconoBusqueda from '../../components/busqueda/IconoBusqueda.vue'
import ResultadosVuelos from '../../components/busqueda/ResultadosVuelos.vue'
import { PASAJEROS_INICIALES } from '../../constants/busqueda/pasajeros'
import { buscarItinerarios } from '../../services/busqueda/itinerarios'
import { cotizarSeleccion } from '../../services/busqueda/tarifas'
import { listarAeropuertos } from '../../services/busqueda/vuelos'
import type { Aeropuerto } from '../../services/busqueda/vuelos'
import type { Itinerario } from '../../types/busqueda/itinerarios'
import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'
import type { ClaseCabina, DetalleCotizacion } from '../../types/busqueda/tarifas'
import { diaDeViaje, duracion, fechaCorta, precioClp } from '../../utils/busqueda/formato'
import { errorPasajeros, resumenPasajeros, totalPasajeros } from '../../utils/busqueda/pasajeros'
import { claveCabina, etiquetaCabina, llegada, nombreVuelo, opcionesPorCabina } from '../../utils/busqueda/tarifas'
import type { OpcionVuelo } from '../../utils/busqueda/tarifas'
import '../../styles/busqueda.css'

interface Busqueda {
  ida: Itinerario[]
  vuelta: Itinerario[]
  pasajeros: PasajerosBusqueda
}

const destinos = [
  { iata: 'SCL', ciudad: 'Santiago', etiqueta: 'Más popular' },
  { iata: 'PMC', ciudad: 'Puerto Montt', etiqueta: 'Oferta especial' },
  { iata: 'BBA', ciudad: 'Balmaceda', etiqueta: 'Escapada sur' },
  { iata: 'PUQ', ciudad: 'Punta Arenas', etiqueta: 'Últimos asientos' },
]
const aeropuertos = ref<Aeropuerto[]>([])
const cargando = ref(true)
const errorAeropuertos = ref('')
const origen = ref('')
const destino = ref('')
const redondo = ref(false)
const fechaRecomendaciones = diaDeViaje(2)
const ida = ref(fechaRecomendaciones)
const vuelta = ref('')
const pasajeros = ref({ ...PASAJEROS_INICIALES })
const cabina = ref<ClaseCabina>('ECONOMY')
const ofertas = ref<Record<string, OpcionVuelo>>({})
const recomendaciones = computed(() => destinos.map(lugar => ({ ...lugar, oferta: ofertas.value[lugar.iata] })))
const buscando = ref(false)
const error = ref('')
const busqueda = ref<Busqueda | null>(null)
const seleccionIda = ref<OpcionVuelo>()
const seleccionVuelta = ref<OpcionVuelo>()
const cotizacion = ref<DetalleCotizacion | null>(null)
const cotizando = ref(false)
const resumen = ref<HTMLDialogElement>()
const principal = ref<HTMLElement>()
let catalogo: AbortController | undefined
let consulta: AbortController | undefined
let cotizacionCtrl: AbortController | undefined

const aeropuerto = (iata: string) => aeropuertos.value.find(a => a.codigoIata === iata)
const textoRuta = (iata: string) => aeropuerto(iata)?.ciudad + ' (' + iata + ')'
const textoPasajeros = computed(() => resumenPasajeros(busqueda.value?.pasajeros ?? pasajeros.value))
const eligiendoVuelta = computed(() => redondo.value && !!seleccionIda.value)
const vuelos = computed(() => {
  if (!busqueda.value) return []
  const salida = seleccionIda.value
  if (!eligiendoVuelta.value || !salida) return busqueda.value.ida
  return busqueda.value.vuelta.filter(v => v.horarioSalida > salida.vuelo.horarioLlegada)
})
const seleccion = computed(() => [seleccionIda.value, seleccionVuelta.value].filter(opcion => opcion !== undefined))
const total = computed(() => seleccion.value.reduce((suma, item) => suma + item.tarifa.precioTotalTarifas, 0))
const router = useRouter()
const packsDistintos = computed(() => new Set(seleccion.value.map(item => item.tarifa.pack.nombre)).size > 1)

function tramosDeReserva(opcion: OpcionVuelo, sentido?: 'IDA' | 'VUELTA') {
  return opcion.vuelo.tramos.map((tramo, i) => {
    const cabina = (opcion.tarifa.tramos.find(t => t.vueloId === tramo.vueloId) ?? opcion.tarifa.tramos[i])?.claseCabina
    return [tramo.vueloId, cabina, sentido].filter(Boolean).join(':')
  })
}

function continuarReserva() {
  const grupo = busqueda.value?.pasajeros
  const [primera] = seleccion.value
  if (!grupo || !primera || packsDistintos.value) return
  const tramos = [
    ...(seleccionIda.value ? tramosDeReserva(seleccionIda.value, redondo.value ? 'IDA' : undefined) : []),
    ...(seleccionVuelta.value ? tramosDeReserva(seleccionVuelta.value, 'VUELTA') : []),
  ]
  const ciudades = new Map<string, string>()
  for (const opcion of seleccion.value) {
    for (const tramo of opcion.vuelo.tramos) {
      ciudades.set(tramo.origenCodigoIata, tramo.origenCiudad)
      ciudades.set(tramo.destinoCodigoIata, tramo.destinoCiudad)
    }
  }
  resumen.value?.close()
  void router.push({
    path: '/reserva',
    query: {
      tramos: tramos.join(','),
      pack: primera.tarifa.pack.nombre,
      adultos: String(grupo.cantidadAdultos),
      ninos: String(grupo.cantidadNinos),
      bebes: String(grupo.cantidadBebes),
      ciudades: [...ciudades].map(([iata, ciudad]) => iata + ':' + ciudad.replace(/[,:]/g, ' ')).join(','),
    },
  })
}

function mensajeError(err: unknown) {
  if (err instanceof Error && !(err instanceof TypeError)) return err.message
  return 'No se pudo conectar con el servicio de vuelos. Intenta nuevamente.'
}

async function cargarAeropuertos() {
  catalogo?.abort()
  const actual = new AbortController()
  catalogo = actual
  cargando.value = true
  errorAeropuertos.value = ''
  ofertas.value = {}
  try {
    const nuevosAeropuertos = await listarAeropuertos(actual.signal)
    if (actual.signal.aborted) return
    aeropuertos.value = nuevosAeropuertos
    if (nuevosAeropuertos.length < 2) {
      errorAeropuertos.value = 'Todavía no hay suficientes aeropuertos para buscar vuelos.'
      return
    }
    origen.value = (aeropuerto('ZCO') ?? aeropuerto('SCL') ?? aeropuertos.value[0])!.codigoIata
    destino.value = (origen.value !== 'SCL' && aeropuerto('SCL') ? 'SCL'
      : aeropuertos.value.find(a => a.codigoIata !== origen.value)!.codigoIata)
    if (!aeropuerto('ZCO')) return
    void Promise.allSettled(destinos.map(async ({ iata }) => {
      if (!aeropuerto(iata)) return
      const candidatos = await buscarItinerarios({
        origen: 'ZCO', destino: iata, fecha: fechaRecomendaciones, pasajeros: PASAJEROS_INICIALES,
      }, actual.signal)
      const [mejor] = opcionesPorCabina(candidatos, 'ECONOMY')
        .sort((a, b) => a.tarifa.precioPorPasajero - b.tarifa.precioPorPasajero)
      if (!actual.signal.aborted && mejor) ofertas.value[iata] = mejor
    }))
  } catch (err) {
    if (!actual.signal.aborted) errorAeropuertos.value = mensajeError(err)
  } finally {
    if (!actual.signal.aborted) cargando.value = false
  }
}

async function alInicio() {
  await nextTick()
  principal.value?.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

function cambiarIda() {
  cotizacionCtrl?.abort()
  cotizacion.value = null
  cotizando.value = false
  seleccionIda.value = undefined
  seleccionVuelta.value = undefined
  void alInicio()
}

function modificar() {
  consulta?.abort()
  buscando.value = false
  error.value = ''
  busqueda.value = null
  cambiarIda()
}

async function buscar() {
  if (buscando.value) return
  if (!aeropuerto(origen.value) || !aeropuerto(destino.value)) {
    error.value = 'Selecciona el origen y el destino de tu viaje.'
    return
  }
  if (origen.value === destino.value) {
    error.value = 'El origen y el destino deben ser distintos.'
    return
  }
  if (!ida.value || ida.value < diaDeViaje()) {
    error.value = 'Elige una fecha de ida desde hoy en adelante.'
    return
  }
  if (redondo.value && (!vuelta.value || vuelta.value < ida.value)) {
    error.value = 'Elige una fecha de vuelta igual o posterior a la ida.'
    return
  }
  const errorGrupo = errorPasajeros(pasajeros.value)
  if (errorGrupo) {
    error.value = errorGrupo
    return
  }

  const actual = new AbortController()
  consulta = actual
  buscando.value = true
  error.value = ''
  const grupo = { ...pasajeros.value }
  const criterios = { origen: origen.value, destino: destino.value, fecha: ida.value, pasajeros: grupo }
  try {
    const [salidas, regresos] = await Promise.all([
      buscarItinerarios(criterios, actual.signal),
      redondo.value ? buscarItinerarios({
        ...criterios, origen: destino.value, destino: origen.value, fecha: vuelta.value,
      }, actual.signal) : [],
    ])
    if (actual.signal.aborted) return
    busqueda.value = { ida: salidas, vuelta: regresos, pasajeros: grupo }
    await alInicio()
  } catch (err) {
    if (!actual.signal.aborted) error.value = mensajeError(err)
  } finally {
    if (!actual.signal.aborted) buscando.value = false
  }
}

function verOferta(iata: string) {
  origen.value = 'ZCO'
  destino.value = iata
  redondo.value = false
  ida.value = fechaRecomendaciones
  cabina.value = 'ECONOMY'
  void buscar()
}

async function cargarCotizacion() {
  const grupo = busqueda.value?.pasajeros
  if (!grupo || !seleccion.value.length) return
  cotizacionCtrl?.abort()
  const actual = new AbortController()
  cotizacionCtrl = actual
  cotizacion.value = null
  cotizando.value = true
  try {
    const solicitudes = seleccion.value.flatMap(opcion =>
      opcion.vuelo.tramos.map((tramo, i) => {
        const tarifaTramo = opcion.tarifa.tramos.find(t => t.vueloId === tramo.vueloId) ?? opcion.tarifa.tramos[i]
        if (!tarifaTramo) return null
        return cotizarSeleccion({
          vueloId: tramo.vueloId,
          tarifaId: tarifaTramo.tarifaId,
          claseCabina: tarifaTramo.claseCabina,
          ...grupo,
        }, actual.signal)
      }),
    ).filter((s): s is Promise<DetalleCotizacion> => s !== null)

    if (!solicitudes.length) return
    const detalles = await Promise.all(solicitudes)
    if (actual.signal.aborted) return
    const agregado = detalles.reduce<DetalleCotizacion>((acc, item) => ({
      ...acc,
      subtotalAdultos: acc.subtotalAdultos + (item.subtotalAdultos ?? 0),
      subtotalNinos: acc.subtotalNinos + (item.subtotalNinos ?? 0),
      subtotalBebes: acc.subtotalBebes + (item.subtotalBebes ?? 0),
      impuestos: acc.impuestos + (item.impuestos ?? 0),
      precioTotal: acc.precioTotal + (item.precioTotal ?? 0),
    }), {
      vueloId: detalles[0]!.vueloId,
      tarifaId: detalles[0]!.tarifaId,
      claseCabina: detalles[0]!.claseCabina,
      subtotalAdultos: 0,
      subtotalNinos: 0,
      subtotalBebes: 0,
      impuestos: 0,
      precioTotal: 0,
    })
    if (agregado.precioTotal > 0) cotizacion.value = agregado
  } catch {
    // Si la cotización remota no está disponible, se mantiene el total de tarifas del catálogo.
  } finally {
    if (!actual.signal.aborted) cotizando.value = false
  }
}

async function seleccionar(opcion: OpcionVuelo) {
  if (eligiendoVuelta.value) seleccionVuelta.value = opcion
  else {
    seleccionIda.value = opcion
    if (redondo.value) {
      await alInicio()
      return
    }
  }
  await nextTick()
  resumen.value?.showModal()
  void cargarCotizacion()
}

onMounted(cargarAeropuertos)
onUnmounted(() => {
  catalogo?.abort()
  consulta?.abort()
  cotizacionCtrl?.abort()
})
</script>

<template>
  <CabeceraBusqueda @volver-al-buscador="modificar" />
  <main ref="principal" class="contenedor" tabindex="-1">
    <template v-if="!busqueda">
      <h1 class="solo-lectores">Buscar vuelos</h1>
      <FormularioVuelos v-model:origen="origen" v-model:destino="destino" v-model:ida="ida"
        v-model:vuelta="vuelta" v-model:redondo="redondo" v-model:pasajeros="pasajeros" v-model:cabina="cabina"
        :aeropuertos="aeropuertos" :cargando="cargando" :error-aeropuertos="errorAeropuertos"
        :buscando="buscando" :error="error" @buscar="buscar" @editar="error = ''" @reintentar="cargarAeropuertos" />

      <section id="destinos" class="destinos" aria-labelledby="destinos-titulo">
        <h2 id="destinos-titulo">Vuelos Recomendados para ti</h2>
        <p>Descubre las mejores tarifas y escapadas seleccionadas especialmente para tu próximo viaje desde Temuco.</p>
        <div class="destinos__cuadricula">
          <article v-for="lugar in recomendaciones" :key="lugar.iata" class="destino">
            <div class="destino__foto" :class="lugar.iata"><span>{{ lugar.etiqueta }}</span></div>
            <div class="destino__contenido">
              <h3>Temuco a {{ lugar.ciudad }}</h3>
              <template v-if="lugar.oferta">
                <p><IconoBusqueda nombre="check" />
                  {{ lugar.oferta.vuelo.cantidadEscalas ? '1 conexión' : 'Vuelo directo' }}
                  · {{ duracion(lugar.oferta.vuelo.duracionTotalMinutos) }}
                </p>
                <p v-if="lugar.oferta.tarifa.pack.incluyeEquipajeCabina">
                  <IconoBusqueda nombre="check" />Equipaje de mano incluido
                </p>
              </template>
              <div class="destino__tarifa">
                <template v-if="lugar.oferta">
                  <span>Tarifa final desde</span>
                  <strong>{{ precioClp(lugar.oferta.tarifa.precioPorPasajero) }} <small>CLP</small></strong>
                </template>
                <span v-else>Consultar disponibilidad</span>
                <button type="button" class="boton-primario" :disabled="buscando || !aeropuerto(lugar.iata) || !aeropuerto('ZCO')"
                  :aria-label="'Ver oferta a ' + lugar.ciudad" @click="verOferta(lugar.iata)">Ver oferta</button>
              </div>
            </div>
          </article>
        </div>
      </section>
    </template>

    <template v-else>
      <section class="resumen" aria-label="Resumen de búsqueda">
        <div><small>Ruta</small><strong>{{ textoRuta(origen) }} → {{ textoRuta(destino) }}</strong></div>
        <div><small>{{ redondo ? 'Fechas' : 'Fecha' }}</small>
          <strong>{{ fechaCorta(ida) }}{{ redondo ? ' – ' + fechaCorta(vuelta) : '' }}</strong>
        </div>
        <div><small>{{ totalPasajeros(busqueda.pasajeros) === 1 ? 'Pasajero' : 'Pasajeros' }}</small>
          <strong>{{ textoPasajeros }} · {{ etiquetaCabina(cabina) }}</strong>
        </div>
        <button type="button" class="boton-secundario" @click="modificar">Modificar búsqueda</button>
      </section>
      <div v-if="eligiendoVuelta && seleccionIda" class="ida-elegida">
        <strong>
          Ida · {{ nombreVuelo(seleccionIda.vuelo) }} · {{ etiquetaCabina(claveCabina(seleccionIda.tarifa)) }}
          · {{ seleccionIda.tarifa.pack.nombre }} · {{ precioClp(seleccionIda.tarifa.precioTotalTarifas) }}
        </strong>
        <button type="button" class="boton-enlace" @click="cambiarIda">Cambiar ida</button>
      </div>
      <ResultadosVuelos :key="eligiendoVuelta ? 'vuelta' : 'ida'" v-model:cabina="cabina"
        :vuelos="vuelos" :pasajeros="busqueda.pasajeros" :vuelta="eligiendoVuelta" :fecha="eligiendoVuelta ? vuelta : ida"
        :origen="aeropuerto(eligiendoVuelta ? destino : origen)!.ciudad"
        :destino="aeropuerto(eligiendoVuelta ? origen : destino)!.ciudad"
        @modificar="modificar" @seleccionar="seleccionar" />
      <dialog ref="resumen" class="modal" aria-labelledby="titulo-seleccion">
        <h2 id="titulo-seleccion">{{ redondo ? 'Vuelos seleccionados' : 'Vuelo seleccionado' }}</h2>
        <div v-for="item in seleccion" :key="item.id" class="seleccion">
          <strong>
            {{ fechaCorta(item.vuelo.horarioSalida.slice(0, 10)) }} · {{ nombreVuelo(item.vuelo) }}
            ({{ item.vuelo.tramos.map(t => t.codigoVuelo).join(' + ') }})
          </strong>
          <p>Llegada {{ llegada(item.vuelo) }} · {{ etiquetaCabina(claveCabina(item.tarifa)) }} ·
            {{ item.tarifa.pack.nombre }} · {{ precioClp(item.tarifa.precioTotalTarifas) }}</p>
        </div>
        <div v-if="cotizacion" class="cotizacion">
          <div v-if="cotizacion.subtotalAdultos > 0" class="cotizacion__fila">
            <span>Adultos</span><span>{{ precioClp(cotizacion.subtotalAdultos) }}</span>
          </div>
          <div v-if="cotizacion.subtotalNinos > 0" class="cotizacion__fila">
            <span>Niños</span><span>{{ precioClp(cotizacion.subtotalNinos) }}</span>
          </div>
          <div v-if="cotizacion.subtotalBebes > 0" class="cotizacion__fila">
            <span>Bebés</span><span>{{ precioClp(cotizacion.subtotalBebes) }}</span>
          </div>
          <div v-if="cotizacion.impuestos > 0" class="cotizacion__fila">
            <span>Impuestos y tasas</span><span>{{ precioClp(cotizacion.impuestos) }}</span>
          </div>
          <div class="cotizacion__total">
            <span>Total cotizado · {{ textoPasajeros }}</span>
            <span>{{ precioClp(cotizacion.precioTotal) }} CLP</span>
          </div>
        </div>
        <strong v-else>Total de tarifas · {{ textoPasajeros }} · {{ precioClp(total) }} CLP</strong>
        <p v-if="cotizando">Calculando desglose de cotización…</p>
        <p v-if="packsDistintos" role="alert">
          Para continuar, la ida y la vuelta deben tener el mismo pack. Cierra esta ventana y elige otra tarifa.
        </p>
        <form method="dialog" class="acciones-modal">
          <button class="boton-secundario">Cerrar</button>
          <button type="button" class="boton-primario" autofocus :disabled="packsDistintos"
            @click="continuarReserva">Continuar a la reserva</button>
        </form>
      </dialog>
    </template>
  </main>
  <footer class="pie-pagina">
    <div class="contenedor">
      <a href="#" aria-label="Inicio de BanduAirlines" @click.prevent="modificar">
        <img src="/busqueda/logo-banduairlines.png" alt="BanduAirlines" width="260" height="73" />
      </a>
      <p>© {{ new Date().getFullYear() }} BanduAirlines Chile. Universidad de La Frontera, Temuco.</p>
      <img class="ufro" src="/busqueda/ufro.webp" alt="Universidad de La Frontera" width="72" height="72" />
    </div>
  </footer>
</template>
