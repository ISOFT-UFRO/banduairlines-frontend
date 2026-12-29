<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { contarAsientosPorCabina, listarAsientos } from '../../services/administracion/aeronaves'
import { clasesCabina, consultaVuelo, listarTarifas, validarId } from '../../services/administracion/tarifas'
import { fechaVuelo, estadoVuelo, obtenerVuelo, vueloFinalizado } from '../../services/administracion/vuelos'
import line3 from '../../assets/administracion/campo-tarifa.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
// Vuelve al listado con los filtros que tenía, si se llegó desde ahí.
const previousPath = window.history.state?.back
const volver = typeof previousPath === 'string' && /^\/administracion\/vuelos(\?|$)/.test(previousPath)
  ? previousPath : { name: 'admin-vuelos' }
const hasTariffs = router.hasRoute('admin-tarifas')
const id = validarId(route.params.id)
const { data: flight, error: flightError, loading: loadingFlight, refresh: refreshFlight } = usarDatosAdministracion(signal =>
  id ? obtenerVuelo(id, signal) : undefined,
)
const { data: seats, error: seatsError, loading: loadingSeats, refresh: refreshSeats } = usarDatosAdministracion(signal =>
  flight.value ? listarAsientos(flight.value.aeronaveId, signal) : undefined,
)
const { data: fares, error: fareError, loading: loadingFares, refresh: refreshFares } = usarDatosAdministracion(signal =>
  id ? listarTarifas(id, '', signal) : undefined,
)
const code = computed(() => flight.value?.codigoVuelo)
const capacityByCabin = computed(() => seats.value ? contarAsientosPorCabina(seats.value) : undefined)
const rows = computed(() => Object.entries(clasesCabina).map(([value, label]) => ({
  value,
  label,
  capacity: capacityByCabin.value ? capacityByCabin.value.get(value as keyof typeof clasesCabina) ?? 0 : undefined,
  packs: fares.value?.filter(item => item.claseCabina === value).map(item => item.nombrePack),
})))

function refresh() {
  if (flightError.value) refreshFlight()
  if (seatsError.value) refreshSeats()
  if (fareError.value) refreshFares()
}
</script>

<template>
  <EncabezadoPagina :title="code ? 'Detalle de vuelo ' + code : 'Detalle de vuelo'" subtitle="Programación del vuelo y oferta comercial asociada.">
    <div v-if="flight && !vueloFinalizado(flight)" class="admin-actions">
      <RouterLink v-if="router.hasRoute('admin-vuelo-cabinas')" class="admin-button" :to="{ name: 'admin-vuelo-cabinas', query: { vueloId: flight.id } }">Configurar cabinas</RouterLink>
      <RouterLink class="admin-button" :to="{ name: 'admin-vuelo-editar', params: { id: flight.id } }">Editar programación</RouterLink>
    </div>
  </EncabezadoPagina>
  <AvisoAdministracion v-if="route.query.guardado === '1'" title="Programación guardada" @dismiss="router.replace({ query: {} })" />

  <section class="admin-card admin-route-form">
    <h2>Datos del vuelo</h2>
    <div class="admin-form-grid">
      <CampoAdministracion label="Código"><input readonly :value="code ?? '—'"></CampoAdministracion>
      <CampoAdministracion label="Ruta"><input readonly :value="flight ? flight.origenCodigoIata + ' → ' + flight.destinoCodigoIata : '—'"></CampoAdministracion>
      <CampoAdministracion label="Avión"><input readonly :value="flight ? flight.aeronaveMatricula + ' · ' + flight.aeronaveModelo : '—'"></CampoAdministracion>
    </div>
    <div class="admin-form-grid admin-grid-four">
      <CampoAdministracion label="Salida" :line-asset="line3"><input readonly :value="fechaVuelo(flight?.salidaProgramada)"></CampoAdministracion>
      <CampoAdministracion label="Llegada" :line-asset="line3"><input readonly :value="fechaVuelo(flight?.llegadaProgramada)"></CampoAdministracion>
      <CampoAdministracion label="Puerta" :line-asset="line3"><input readonly value="—"></CampoAdministracion>
      <CampoAdministracion label="Estado" :line-asset="line3"><input readonly :value="estadoVuelo(flight?.estado)"></CampoAdministracion>
    </div>
    <div class="admin-form-intro">
      <h2>Clases y capacidad</h2>
      <p>La capacidad corresponde a los asientos registrados en la aeronave asignada.</p>
    </div>
    <EstadoFormulario :loading="loadingFlight || loadingSeats || loadingFares" :error="flightError || seatsError || fareError"
      @retry="refresh" @request-login="emit('request-login')" />
  </section>

  <TablaAdministracion v-if="id && flight" label="Clases y capacidad" :headers="['Clase', 'Capacidad', 'Tarifas configuradas', 'Acción']" table-class="admin-cabin-table"
    :filas="rows" sin-paginacion :loading="loadingSeats || loadingFares" error="" empty-message="" @request-login="emit('request-login')">
    <template #columns><colgroup><col style="width: 21%"><col style="width: 14%"><col style="width: 25%"><col></colgroup></template>
    <template #default="{ filasVisibles }">
      <tr v-for="item in filasVisibles" :key="item.value">
        <td>{{ item.label }}</td><td>{{ item.capacity ?? '—' }}</td>
        <td>{{ item.packs ? (item.packs.join(' · ') || 'Sin tarifas') : '—' }}</td>
        <td><RouterLink v-if="hasTariffs" class="admin-button compact" :to="{ name: 'admin-tarifas', query: { ...consultaVuelo({ id, code }), clase: item.value } }">Ver tarifas</RouterLink></td>
      </tr>
    </template>
  </TablaAdministracion>
  <div class="admin-actions"><RouterLink class="admin-button" :to="volver">Volver a vuelos</RouterLink></div>
</template>
