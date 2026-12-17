<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { obtenerAeropuerto } from '../../services/administracion/aeropuertos'
import { validarId } from '../../services/administracion/tarifas'
import line from '../../assets/administracion/linea-campo-doble.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const id = validarId(useRoute().params.id)
const { data: airport, loading, error, refresh } = usarDatosAdministracion(signal => id ? obtenerAeropuerto(id, signal) : undefined)
</script>

<template>
  <EncabezadoPagina title="Detalle de aeropuerto" subtitle="Consulta los datos del catálogo de aeropuertos." />

  <section class="admin-card admin-route-form admin-consultation" :aria-busy="loading">
    <h2>Datos del aeropuerto</h2>
    <template v-if="airport">
      <div class="admin-form-grid admin-form-grid-pair">
        <CampoAdministracion label="Código IATA" :line-asset="line"><input readonly :value="airport.codigoIata"></CampoAdministracion>
        <CampoAdministracion label="Nombre" :line-asset="line"><input readonly :value="airport.nombre" :title="airport.nombre"></CampoAdministracion>
      </div>
      <div class="admin-form-grid admin-form-grid-pair">
        <CampoAdministracion label="Ciudad" :line-asset="line"><input readonly :value="airport.ciudad"></CampoAdministracion>
        <CampoAdministracion label="País" :line-asset="line"><input readonly :value="airport.pais ?? '—'"></CampoAdministracion>
      </div>
      <div class="admin-form-grid admin-form-grid-pair">
        <CampoAdministracion label="Zona horaria" :line-asset="line"><input readonly :value="airport.zonaHoraria ?? '—'"></CampoAdministracion>
      </div>
    </template>
    <EstadoFormulario v-else :loading="loading" :error="error" @request-login="emit('request-login')" @retry="refresh" />
    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-aeropuertos' }">Volver a aeropuertos</RouterLink>
      <RouterLink v-if="airport" class="admin-button primary" :to="{ name: 'admin-aeropuerto-editar', params: { id: airport.id } }">Editar</RouterLink>
    </div>
  </section>
</template>
