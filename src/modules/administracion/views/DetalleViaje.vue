<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CampoAdministracion from '../components/CampoAdministracion.vue'
import EstadoFormulario from '../components/EstadoFormulario.vue'
import EncabezadoPagina from '../components/EncabezadoPagina.vue'
import { usarResultadosViajes } from '../composables/usarResultadosViajes'
import { sesionAdministracion } from '../services/api'
import { claveViaje } from '../services/viajes'
import { consultaCriterios, fechaVuelo, interpretarCriterios } from '../services/vuelos'
import line1 from '../assets/campo-viaje-1.svg'
import line2 from '../assets/campo-viaje-2.svg'
import line3 from '../assets/campo-viaje-3.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const criteria = computed(() => interpretarCriterios(route.query))
const { data, loading, error, refresh } = usarResultadosViajes(() => criteria.value)
const trip = computed(() => data.value?.find(item => claveViaje(item) === route.query.tramos))
const firstLeg = computed(() => trip.value?.tramos[0])
const connection = computed(() => trip.value?.tramos[1])
</script>

<template>
  <EncabezadoPagina title="Detalle del viaje" subtitle="Consulta los tramos de un itinerario de Búsqueda." />

  <section class="admin-card admin-route-form admin-consultation" :aria-busy="loading">
    <div class="admin-consultation-intro">
      <h2>Configuración del viaje</h2>
      <p>Los vuelos se consultan en Búsqueda. La gestión de itinerarios está pendiente.</p>
    </div>
    <template v-if="trip && firstLeg">
      <CampoAdministracion label="Vuelos del itinerario" :line-asset="line1">
        <input readonly :value="trip.tramos.map(item => item.codigoVuelo).join(' · ')">
      </CampoAdministracion>
      <div class="admin-consultation-intro">
        <h2>Tramo 1</h2>
        <p>{{ connection ? 'Primer vuelo del itinerario.' : 'Vuelo directo.' }}</p>
      </div>
      <div class="admin-form-grid">
        <CampoAdministracion label="Vuelo" :line-asset="line2"><input readonly :value="firstLeg.codigoVuelo"></CampoAdministracion>
        <CampoAdministracion label="Ruta" :line-asset="line3"><input readonly :value="firstLeg.origenCodigoIata + ' → ' + firstLeg.destinoCodigoIata"></CampoAdministracion>
        <CampoAdministracion label="Horario de salida" :line-asset="line2"><input readonly :value="fechaVuelo(firstLeg.salidaProgramada)"></CampoAdministracion>
      </div>
      <div class="admin-consultation-intro">
        <h2>Tramo 2 · conexión</h2>
        <p>{{ connection ? 'Segundo vuelo del itinerario.' : 'Este itinerario no tiene conexión.' }}</p>
      </div>
      <div v-if="connection" class="admin-form-grid">
        <CampoAdministracion label="Vuelo de conexión" :line-asset="line2"><input readonly :value="connection.codigoVuelo"></CampoAdministracion>
        <CampoAdministracion label="Aeropuerto de conexión" :line-asset="line3"><input readonly :value="trip.aeropuertoEscalaIata ?? '—'"></CampoAdministracion>
        <CampoAdministracion label="Tiempo de conexión" :line-asset="line2"><input readonly :value="trip.tiempoEscalaMinutos !== null ? trip.tiempoEscalaMinutos + ' min' : '—'"></CampoAdministracion>
      </div>
    </template>
    <template v-else>
      <EstadoFormulario :loading="loading" :error="error" @retry="refresh" @request-login="emit('request-login')" />
      <p v-if="sesionAdministracion && (!criteria || !route.query.tramos)" class="admin-list-note">Selecciona un itinerario desde el listado de viajes.</p>
      <p v-else-if="!loading && data" class="admin-list-note" role="status">El itinerario ya no está disponible en los resultados.</p>
    </template>
    <div class="admin-actions"><RouterLink class="admin-button" :to="{ name: 'admin-viajes', query: consultaCriterios(criteria) }">Volver a viajes</RouterLink></div>
  </section>
</template>
