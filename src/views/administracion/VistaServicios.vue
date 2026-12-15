<script setup lang="ts">
import ListaCatalogo from '../../components/administracion/ListaCatalogo.vue'
import { extras, tiposServicio, formatoMoneda, type Servicio } from '../../services/administracion/catalogos'

const emit = defineEmits<{ 'request-login': [] }>()
const searchText = (row: Servicio) => row.nombre + ' ' + tiposServicio[row.tipo]
</script>

<template>
  <ListaCatalogo :catalog="extras" resource="servicios" title="Servicios adicionales"
    subtitle="Configura el precio de los servicios definidos por el sistema."
    singular="servicio" create-label="Configurar servicio" search-label="Buscar servicio"
    :headers="['Servicio', 'Precio', 'Estado', 'Acciones']" table-class="admin-services-table"
    :search-text="searchText" @request-login="emit('request-login')">
    <template #columns><colgroup><col style="width: 24.5%"><col style="width: 13.1%"><col style="width: 12.5%"><col></colgroup></template>
    <template #default="{ row }">
      <td>{{ row.nombre }}</td>
      <td>{{ formatoMoneda.format(row.precio) }}</td>
      <td>{{ row.activo ? 'Activo' : 'Inactivo' }}</td>
    </template>
  </ListaCatalogo>
</template>
