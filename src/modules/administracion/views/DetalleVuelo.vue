<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CampoAdministracion from '../components/CampoAdministracion.vue'
import EstadoFormulario from '../components/EstadoFormulario.vue'
import TablaAdministracion from '../components/TablaAdministracion.vue'
import AvisoAdministracion from '../components/AvisoAdministracion.vue'
import EncabezadoPagina from '../components/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../composables/usarDatosAdministracion'
import { contarAsientosPorCabina, listarAsientos } from '../services/aeronaves'
import { clasesCabina, consultaVuelo, listarTarifas, buscarVuelos, validarId } from '../services/tarifas'
import { consultaCriterios, fechaVuelo, estadoVuelo, obtenerDisponibilidad, interpretarCriterios, filaProgramacion, vuelosProgramados, filaBusqueda } from '../services/vuelos'
import line1 from '../assets/campo-detalle-vuelo-1.svg'
import line2 from '../assets/campo-detalle-vuelo-2.svg'
import line3 from '../assets/campo-detalle-vuelo-3.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const hasTariffs = router.hasRoute('admin-tarifas')
const id = validarId(route.params.id)
const criteria = computed(() => interpretarCriterios(route.query))
const program = computed(() => vuelosProgramados.value.find(item => item.id === id))
const { data: flights, error: flightError, loading: loadingFlight, refresh: refreshFlight } = usarDatosAdministracion(signal =>
  criteria.value ? buscarVuelos(criteria.value.origin, criteria.value.destination, criteria.value.date, signal) : undefined,
)
const { data: availability, error: availabilityError, loading: loadingAvailability, refresh: refreshAvailability } = usarDatosAdministracion(signal =>
  id && !program.value ? obtenerDisponibilidad(id, signal) : undefined,
)
const { data: seats, error: seatsError, loading: loadingSeats, refresh: refreshSeats } = usarDatosAdministracion(signal =>
  program.value ? listarAsientos(program.value.aeronaveId, signal) : undefined,
)
const { data: fares, error: fareError, loading: loadingFares, refresh: refreshFares } = usarDatosAdministracion(signal =>
  id ? listarTarifas(id, '', signal) : undefined,
)
const flight = computed(() => {
  const found = flights.value?.find(item => item.id === id)
  return found ? filaBusqueda(found, program.value?.aeronaveMatricula) : program.value ? filaProgramacion(program.value) : undefined
})
const code = computed(() => flight.value?.code ?? availability.value?.[0]?.codigoVuelo)
const capacityByCabin = computed(() => seats.value ? contarAsientosPorCabina(seats.value) : undefined)
const loadingCapacity = computed(() => loadingAvailability.value || loadingSeats.value)
const rows = computed(() => Object.entries(clasesCabina).map(([value, label]) => {
  const info = availability.value?.find(item => item.claseCabina === value)
  const packs = fares.value?.filter(item => item.claseCabina === value).map(item => item.nombrePack)
  const capacity = capacityByCabin.value
    ? capacityByCabin.value.get(value as keyof typeof clasesCabina) ?? 0
    : info?.capacidadTotal
  return { value, label, capacity, packs }
}))

function refresh() {
  if (flightError.value) refreshFlight()
  if (availabilityError.value) refreshAvailability()
  if (seatsError.value) refreshSeats()
  if (fareError.value) refreshFares()
}
</script>

<template>
  <EncabezadoPagina :title="code ? 'Detalle de vuelo ' + code : 'Detalle de vuelo'" subtitle="Información consumida desde Búsqueda y oferta comercial asociada.">
    <RouterLink v-if="program" class="admin-button" :to="{ name: 'admin-vuelo-editar', params: { id: program.id } }">Editar programación</RouterLink>
  </EncabezadoPagina>
  <AvisoAdministracion v-if="route.query.guardado === '1'" title="Programación guardada"
    @dismiss="router.replace({ query: consultaCriterios(criteria) })" />

  <section class="admin-card admin-route-form">
    <h2>Datos del vuelo</h2>
    <div class="admin-form-grid">
      <CampoAdministracion label="Código" :line-asset="line1"><input readonly :value="code ?? '—'"></CampoAdministracion>
      <CampoAdministracion label="Ruta" :line-asset="line2"><input readonly :value="flight ? flight.origin + ' → ' + flight.destination : '—'"></CampoAdministracion>
      <CampoAdministracion label="Avión" :line-asset="line1"><input readonly :value="flight?.registration ?? '—'"></CampoAdministracion>
    </div>
    <div class="admin-form-grid admin-grid-four">
      <CampoAdministracion label="Salida" :line-asset="line3"><input readonly :value="fechaVuelo(flight?.departure)"></CampoAdministracion>
      <CampoAdministracion label="Llegada" :line-asset="line3"><input readonly :value="fechaVuelo(flight?.arrival)"></CampoAdministracion>
      <CampoAdministracion label="Puerta" :line-asset="line3"><input readonly value="—"></CampoAdministracion>
      <CampoAdministracion label="Estado" :line-asset="line3"><input readonly :value="estadoVuelo(flight?.state)"></CampoAdministracion>
    </div>
    <div class="admin-form-intro">
      <h2>Clases y capacidad</h2>
      <p v-if="program">La capacidad corresponde a los asientos registrados en la aeronave asignada.</p>
      <p v-else>Búsqueda informa la capacidad de las clases con tarifas activas. Los guiones indican que la capacidad no está informada.</p>
    </div>
    <EstadoFormulario :loading="loadingFlight || loadingCapacity || loadingFares" :error="flightError || availabilityError || seatsError || fareError"
      @retry="refresh" @request-login="emit('request-login')" />
  </section>

  <TablaAdministracion v-if="id" label="Clases y capacidad" :headers="['Clase', 'Capacidad', 'Tarifas configuradas', 'Acción']" table-class="admin-cabin-table"
    :empty="false" :loading="loadingCapacity || loadingFares" error="" empty-message="" @request-login="emit('request-login')">
    <template #columns><colgroup><col style="width: 21%"><col style="width: 14%"><col style="width: 25%"><col></colgroup></template>
    <tr v-for="item in rows" :key="item.value">
      <td>{{ item.label }}</td><td>{{ item.capacity ?? '—' }}</td>
      <td>{{ item.packs ? (item.packs.join(' · ') || 'Sin tarifas') : '—' }}</td>
      <td><RouterLink v-if="hasTariffs" class="admin-button compact" :to="{ name: 'admin-tarifas', query: { ...consultaVuelo({ id, code }), clase: item.value } }">Ver tarifas</RouterLink></td>
    </tr>
  </TablaAdministracion>
  <div class="admin-actions"><RouterLink class="admin-button" :to="{ name: 'admin-vuelos', query: consultaCriterios(criteria) }">Volver a vuelos</RouterLink></div>
</template>
