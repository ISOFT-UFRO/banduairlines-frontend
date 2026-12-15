<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion } from '../../services/administracion/api'
import { listarAeropuertos } from '../../services/administracion/rutas'
import { validarId } from '../../services/administracion/tarifas'
import line from '../../assets/administracion/linea-campo-doble.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const { data: airports, loading, error, refresh } = usarDatosAdministracion(listarAeropuertos)
const airport = computed(() => airports.value?.find(item => item.id === validarId(route.params.id)))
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
    </template>
    <EstadoFormulario v-else :loading="loading" :error="error" @request-login="emit('request-login')" @retry="refresh" />
    <p v-if="sesionAdministracion && !loading && airports && !airport" class="admin-error" role="alert">
      Este aeropuerto no existe en el catálogo.
    </p>
    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-aeropuertos' }">Volver a aeropuertos</RouterLink>
    </div>
  </section>
</template>
