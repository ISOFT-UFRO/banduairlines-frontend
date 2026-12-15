<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { tiposDescuento, tiposServicio } from '../../services/administracion/catalogos'
import { clasesCabina } from '../../services/administracion/tarifas'
import { estadosVuelo } from '../../services/administracion/vuelos'

const route = useRoute()
const types = computed(() => route.name === 'admin-tipos')
const descriptions = { ECONOMY: 'Clase base', PREMIUM_ECONOMY: 'Mayor comodidad', BUSINESS: 'Servicio superior' }
const definitions = [
  { label: 'Estado de vuelo', values: Object.values(estadosVuelo) },
  { label: 'Tipo tarifa', values: ['Basic', 'Light', 'Full'] },
  { label: 'Tipo descuento', values: Object.values(tiposDescuento) },
  { label: 'Tipo servicio', values: Object.values(tiposServicio) },
  { label: 'Tipo equipaje', values: ['Artículo personal', 'Equipaje de cabina', 'Equipaje de bodega'] },
  { label: 'Clase cabina', values: Object.values(clasesCabina) },
]
</script>

<template>
  <EncabezadoPagina :title="types ? 'Tipos del sistema' : 'Clases de cabina'"
    :subtitle="types ? 'Referencia de las enumeraciones compartidas.' : 'Referencia de las clases disponibles definidas por el sistema.'">
    <RouterLink class="admin-button" :to="{ name: types ? 'admin-configuracion' : 'admin-tipos' }">{{ types ? 'Clases de cabina' : 'Tipos del sistema' }}</RouterLink>
  </EncabezadoPagina>

  <section v-if="types" class="admin-card admin-config-types">
    <h2>Enumeraciones</h2>
    <dl>
      <div v-for="item in definitions" :key="item.label"><dt>{{ item.label }}</dt><dd>{{ item.values.join(' · ') }}</dd></div>
    </dl>
  </section>
  <template v-else>
    <div class="admin-config-cabins">
      <section v-for="(label, value) in clasesCabina" :key="value" class="admin-card admin-form-intro">
        <h2>{{ label }}</h2><p>{{ descriptions[value] }}</p><span>Definida por el sistema</span>
      </section>
    </div>
    <section class="admin-card admin-form-intro">
      <h2>Uso</h2><p>La disponibilidad y capacidad por clase dependen de la aeronave asignada a cada vuelo.</p>
    </section>
  </template>
</template>
