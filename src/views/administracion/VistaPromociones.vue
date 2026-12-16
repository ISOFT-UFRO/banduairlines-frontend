<script setup lang="ts">
import ListaCatalogo from '../../components/administracion/ListaCatalogo.vue'
import { tiposDescuento, fechaHoraLocalActual, formatoMoneda, promociones, fechaCorta, type Promocion } from '../../services/administracion/catalogos'

const emit = defineEmits<{ 'request-login': [] }>()
const searchText = (row: Promocion) => row.codigo
const filterValue = (row: Promocion) => row.tipoDescuento
const expired = (row: Promocion) => row.vigenteHasta < fechaHoraLocalActual()

function status(row: Promocion): string {
  if (expired(row)) return 'Vencida'
  return row.activa ? 'Activa' : 'Inactiva'
}
</script>

<template>
  <ListaCatalogo :catalog="promociones" resource="promociones" title="Promociones"
    subtitle="Administra códigos promocionales con vigencia y descuento."
    singular="promoción" create-label="Crear promoción" search-label="Buscar código promocional"
    :headers="['Código', 'Tipo', 'Valor', 'Inicio', 'Expira', 'Estado', 'Acciones']" table-class="admin-promotions-table"
    :search-text="searchText" :filter-options="tiposDescuento" :filter-value="filterValue" :read-only="expired"
    show-state-action @request-login="emit('request-login')">
    <template #columns>
      <colgroup>
        <col style="width: 10.65%"><col style="width: 11.2%"><col style="width: 8.55%">
        <col style="width: 10.5%"><col style="width: 10.5%"><col style="width: 9.2%"><col>
      </colgroup>
    </template>
    <template #default="{ row }">
      <td>{{ row.codigo }}</td>
      <td>{{ tiposDescuento[row.tipoDescuento] }}</td>
      <td>{{ row.tipoDescuento === 'PORCENTAJE' ? row.valor.toLocaleString('es-CL') + '%' : formatoMoneda.format(row.valor) }}</td>
      <td>{{ fechaCorta(row.vigenteDesde) }}</td>
      <td>{{ fechaCorta(row.vigenteHasta) }}</td>
      <td>{{ status(row) }}</td>
    </template>
  </ListaCatalogo>
</template>
