<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoAdministracion from '../../components/administracion/DialogoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { listarRutas } from '../../services/administracion/rutas'
import { contarPromocionesVigentes } from '../../services/administracion/panel'
import { listarPacks } from '../../services/administracion/tarifas'
import { fechaHoraLocalActual } from '../../services/administracion/catalogos'
import { fechaVuelo, estadoVuelo, listarVuelos } from '../../services/administracion/vuelos'
import { listarAeronaves } from '../../services/administracion/aeronaves'

const emit = defineEmits<{ 'request-login': [] }>()
const router = useRouter()
const configuration = ref(false)
const routes = usarDatosAdministracion(signal => listarRutas({ page: 0, size: 1 }, signal))
const promociones = usarDatosAdministracion(contarPromocionesVigentes)
const packs = usarDatosAdministracion(listarPacks)
const aircraft = usarDatosAdministracion(listarAeronaves)
const flights = usarDatosAdministracion(listarVuelos)
const upcoming = computed(() => {
  const now = fechaHoraLocalActual()
  return (flights.data.value ?? [])
    .filter(item => item.salidaProgramada >= now)
    .sort((left, right) => left.salidaProgramada.localeCompare(right.salidaProgramada))
    .slice(0, 3)
})
const activeAircraft = computed(() => aircraft.data.value?.filter(item => item.estado === 'ACTIVA').length)
const activePacks = computed(() => packs.data.value?.filter(pack => pack.activo).length)
const metrics = [routes, promociones, packs, aircraft, flights]
const loading = computed(() => metrics.some(metric => metric.loading.value))
const error = computed(() => metrics.find(metric => metric.error.value)?.error.value)

function retryMetrics() {
  for (const metric of metrics) {
    if (metric.error.value) metric.refresh()
  }
}

const accionesRapidas = [
  { label: 'Registrar aeronave', route: 'admin-aeronave-nueva' },
  { label: 'Crear ruta', route: 'admin-ruta-nueva' },
  { label: 'Configurar tarifa', route: 'admin-tarifa-nueva' },
  { label: 'Nueva promoción', route: 'admin-promociones-nuevo' },
  { label: 'Programar vuelo', route: 'admin-vuelo-nuevo' },
  { label: 'Gestionar administradores', route: 'cuentas-administradores' },
]
</script>

<template>
  <EncabezadoPagina title="Panel de Administración" subtitle="Gestiona la base operacional y comercial de BanduAirlines.">
    <button class="admin-button primary admin-configuration" @click="configuration = true">Nueva configuración</button>
  </EncabezadoPagina>

  <section class="admin-metrics" aria-label="Resumen operacional">
    <article class="admin-card admin-metric">
      <strong>{{ activeAircraft ?? '—' }}</strong><h2>Aeronaves</h2><p>Activas en la flota</p>
    </article>
    <article class="admin-card admin-metric">
      <strong>{{ routes.data.value?.totalElements ?? '—' }}</strong><h2>Rutas</h2><p>Rutas configuradas</p>
    </article>
    <article class="admin-card admin-metric">
      <strong>{{ activePacks ?? '—' }}</strong><h2>Tarifas</h2><p>Packs activos</p>
    </article>
    <article class="admin-card admin-metric">
      <strong>{{ promociones.data.value ?? '—' }}</strong><h2>Promociones</h2><p>Códigos vigentes</p>
    </article>
  </section>
  <EstadoFormulario :loading="loading" :error="error" @request-login="emit('request-login')" @retry="retryMetrics" />

  <div class="admin-dashboard">
    <section class="admin-card admin-quick">
      <h2>Acciones rápidas</h2>
      <p>Accesos para mantener la información base del sistema.</p>
      <RouterLink v-for="action in accionesRapidas.filter(item => router.hasRoute(item.route))" :key="action.label" :to="{ name: action.route }">{{ action.label }}</RouterLink>
    </section>

    <section class="admin-card admin-flights">
      <h2>Próximos vuelos</h2>
      <p>Las tres salidas programadas más cercanas.</p>
      <div class="admin-table-scroll">
        <table class="admin-table admin-flight-table" aria-label="Próximos vuelos">
          <colgroup><col class="flight-code"><col class="flight-route"><col class="flight-time"><col class="flight-status"><col></colgroup>
          <thead><tr><th>Código</th><th>Ruta</th><th>Salida</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            <tr v-for="item in upcoming" :key="item.id">
              <td>{{ item.codigoVuelo }}</td><td>{{ item.origenCodigoIata }} → {{ item.destinoCodigoIata }}</td>
              <td>{{ fechaVuelo(item.salidaProgramada, false) }}</td><td>{{ estadoVuelo(item.estado) }}</td>
              <td><RouterLink v-if="router.hasRoute('admin-vuelo-detalle')" class="admin-preview-link" :to="{ name: 'admin-vuelo-detalle', params: { id: item.id } }">Ver detalle</RouterLink></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="flights.data.value && !upcoming.length" role="status">No hay próximos vuelos programados.</p>
    </section>
  </div>

  <DialogoAdministracion :open="configuration" title="Nueva configuración" @dismiss="configuration = false">
    <div class="admin-actions">
      <button class="admin-button" autofocus @click="configuration = false">Cancelar</button>
      <RouterLink v-if="router.hasRoute('admin-servicios-nuevo')" class="admin-button" :to="{ name: 'admin-servicios-nuevo' }" @click="configuration = false">Servicio</RouterLink>
      <RouterLink v-if="router.hasRoute('admin-promociones-nuevo')" class="admin-button" :to="{ name: 'admin-promociones-nuevo' }" @click="configuration = false">Promoción</RouterLink>
      <RouterLink v-if="router.hasRoute('admin-ruta-nueva')" class="admin-button primary" :to="{ name: 'admin-ruta-nueva' }" @click="configuration = false">Crear ruta</RouterLink>
    </div>
  </DialogoAdministracion>
</template>
