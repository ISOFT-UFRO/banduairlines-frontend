<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { consultaContextoTarifa, listarPacks } from '../../services/administracion/tarifas'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const context = computed(() => consultaContextoTarifa(route.query))
const search = ref('')
const { data: packs, loading, error, refresh } = usarDatosAdministracion(listarPacks)
const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return (packs.value ?? []).filter(pack => pack.nombre.toLocaleLowerCase('es-CL').includes(term))
})
</script>

<template>
  <EncabezadoPagina title="Packs" subtitle="Configura los beneficios que puedes usar al crear tarifas.">
    <div class="admin-row-actions admin-toolbar-wrap">
      <RouterLink v-if="router.hasRoute('admin-tarifas')" class="admin-button" :to="{ name: 'admin-tarifas', query: context }">Ver tarifas</RouterLink>
      <RouterLink class="admin-button primary" :to="{ name: 'admin-pack-nuevo', query: context }">Crear pack</RouterLink>
    </div>
  </EncabezadoPagina>

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar por nombre de pack" />
  </div>

  <AvisoAdministracion v-if="route.query.guardado === '1'" title="Pack guardado"
    @dismiss="router.replace({ query: context })" />

  <TablaAdministracion label="Packs" :headers="['Pack', 'Selección de asiento', 'Embarque prioritario', 'Permite cambios', 'Estado', 'Acciones']"
    table-class="admin-packs-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
    empty-message="No hay packs que coincidan con la búsqueda."
    @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 18%"><col style="width: 14%"><col style="width: 14%"><col style="width: 12%"><col style="width: 8%"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="pack in filasVisibles" :key="pack.id">
        <td>{{ pack.nombre }}</td>
        <td>{{ pack.incluyeSeleccionAsiento ? 'Sí' : 'No' }}</td>
        <td>{{ pack.incluyeEmbarquePrioritario ? 'Sí' : 'No' }}</td>
        <td>{{ pack.permiteCambios ? 'Sí' : 'No' }}</td>
        <td>{{ pack.activo ? 'Activo' : 'Inactivo' }}</td>
        <td>
          <div class="admin-row-actions">
            <RouterLink class="admin-button compact" :to="{ name: 'admin-pack-editar', params: { id: pack.id }, query: context }">Editar</RouterLink>
            <RouterLink v-if="router.hasRoute('admin-equipaje')" class="admin-button compact" :to="{ name: 'admin-equipaje', query: { pack: pack.id, configurar: '1' } }">Configurar equipaje</RouterLink>
          </div>
        </td>
      </tr>
    </template>
  </TablaAdministracion>
</template>
