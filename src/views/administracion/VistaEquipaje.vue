<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import TablaAdministracion from '../../components/administracion/TablaAdministracion.vue'
import AvisoAdministracion from '../../components/administracion/AvisoAdministracion.vue'
import BotonBorrarFiltros from '../../components/administracion/BotonBorrarFiltros.vue'
import BuscadorAdministracion from '../../components/administracion/BuscadorAdministracion.vue'
import InterruptorAdministracion from '../../components/administracion/InterruptorAdministracion.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import { obtenerEquipaje, listarPacks, guardarEquipaje, validarId, type DatosEquipaje } from '../../services/administracion/tarifas'
import line from '../../assets/administracion/campo-equipaje.svg'

const barraFiltros = useTemplateRef<HTMLElement>('barraFiltros')
const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const requestedPack = validarId(route.query.pack)
const kinds = { cabin: 'Equipaje de cabina', hold: 'Equipaje de bodega' }
type BaggageKind = keyof typeof kinds
const kgEstandar = 23

const search = ref('')
const packFilter = ref<number | ''>(requestedPack ?? '')
const kindFilter = ref<BaggageKind | ''>('')
const activeKind = ref<BaggageKind>('hold')
const selected = ref(route.query.configurar === '1' ? requestedPack : undefined)
const included = ref(false)
const pieces = ref<number | ''>('')
const saving = ref(false)
const errorGuardado = ref('')
const notice = ref('')
const guard = useTemplateRef('guard')
const baseline = shallowRef<DatosEquipaje>()
const { data: packs, loading, error, refresh } = usarDatosAdministracion(listarPacks)
const { data: baggage, loading: loadingBaggage, error: baggageError, refresh: refreshBaggage } = usarDatosAdministracion(signal =>
  selected.value === undefined ? undefined : obtenerEquipaje(selected.value, signal),
)
const dirty = computed(() => !!baseline.value && (
  baseline.value.incluyeEquipajeCabina !== included.value
  || baseline.value.piezasBodegaIncluidas !== pieces.value
))
const rows = computed(() => {
  const term = search.value.trim().toLocaleLowerCase('es-CL')
  return (packs.value ?? []).filter(pack =>
    (!packFilter.value || pack.id === packFilter.value) && pack.nombre.toLocaleLowerCase('es-CL').includes(term),
  ).flatMap(pack => [
    { pack, kind: 'cabin' as const, count: pack.incluyeEquipajeCabina ? 'Incluido' : 'No incluido' },
    { pack, kind: 'hold' as const, count: pack.piezasBodegaIncluidas },
  ]).filter(row => !kindFilter.value || row.kind === kindFilter.value)
})

function fill(value: DatosEquipaje) {
  baseline.value = value
  included.value = value.incluyeEquipajeCabina
  pieces.value = value.piezasBodegaIncluidas
}

watch(baggage, record => { if (record && !dirty.value) fill(record) })

async function edit(packId?: number, kind?: BaggageKind) {
  if (saving.value) return
  if (selected.value === packId && kind) {
    activeKind.value = kind
    return
  }
  if (dirty.value && !await guard.value?.confirmDiscard()) return
  baseline.value = undefined
  errorGuardado.value = ''
  selected.value = packId
  if (kind) activeKind.value = kind
}

async function submit() {
  const original = baseline.value
  if (!original || !baggage.value || !sesionAdministracion.value || saving.value || selected.value === undefined) return
  const count = pieces.value
  if (count === '' || !Number.isInteger(count) || count < 0 || count > 2_147_483_647) {
    errorGuardado.value = 'Ingresa una cantidad entera de piezas de bodega.'
    return
  }
  // El peso no se edita aquí, pero la API lo exige si hay piezas: se conserva el del pack o se usa el estándar.
  const kg = count > 0 ? original.kgPorPiezaBodega || kgEstandar : 0
  saving.value = true
  errorGuardado.value = ''
  try {
    const result = await guardarEquipaje(selected.value, {
      incluyeEquipajeCabina: included.value, piezasBodegaIncluidas: count, kgPorPiezaBodega: kg,
    })
    fill(result)
    notice.value = 'Se actualizó el equipaje del pack ' + result.nombrePack + '.'
    refresh()
  } catch (cause) {
    errorGuardado.value = mensajeError(cause)
  } finally {
    saving.value = false
  }
}

function clearFilters() {
  search.value = packFilter.value = kindFilter.value = ''
}
</script>

<template>
  <EncabezadoPagina title="Equipaje" subtitle="Consulta y ajusta las condiciones de equipaje asociadas a cada pack." />

  <div ref="barraFiltros" class="admin-toolbar admin-toolbar-wrap">
    <BuscadorAdministracion v-model="search" label="Buscar por pack" />
    <select v-model="kindFilter" class="admin-button admin-filter" aria-label="Filtrar por tipo de equipaje">
      <option value="">Tipo equipaje</option>
      <option v-for="(label, key) in kinds" :key="key" :value="key">{{ label }}</option>
    </select>
    <select v-model="packFilter" class="admin-button admin-filter" aria-label="Filtrar por pack">
      <option value="">Pack</option>
      <option v-for="pack in packs" :key="pack.id" :value="pack.id">{{ pack.nombre }}</option>
    </select>
    <BotonBorrarFiltros :active="!!(search || packFilter || kindFilter)" @clear="clearFilters" />
  </div>

  <AvisoAdministracion v-if="notice" title="Equipaje actualizado" :message="notice" @dismiss="notice = ''" />

  <TablaAdministracion label="Equipaje por pack" :headers="['Pack', 'Tipo', 'Cantidad / inclusión', 'Acciones']"
    table-class="admin-baggage-table" :filas="rows" :barra-filtros="barraFiltros" :loading="loading" :error="error"
    empty-message="No hay equipaje que coincida con la búsqueda." @request-login="emit('request-login')" @retry="refresh">
    <template #columns>
      <colgroup><col style="width: 20%"><col style="width: 24%"><col style="width: 22%"><col></colgroup>
    </template>
    <template #default="{ filasVisibles }">
      <tr v-for="row in filasVisibles" :key="row.pack.id + '-' + row.kind">
        <td>{{ row.pack.nombre }}</td>
        <td>{{ kinds[row.kind] }}</td>
        <td>{{ row.count }}</td>
        <td><button type="button" class="admin-button compact" :aria-label="'Editar ' + kinds[row.kind] + ' de ' + row.pack.nombre" :disabled="saving" @click="edit(row.pack.id, row.kind)">Editar</button></td>
      </tr>
    </template>
  </TablaAdministracion>

  <form v-if="selected !== undefined" class="admin-card admin-route-form" @submit.prevent="submit">
    <div class="admin-form-intro">
      <h2>Editar configuración de equipaje</h2>
      <p v-if="baggage">Los cambios se aplican a todas las tarifas del pack {{ baggage.nombrePack }}.</p>
    </div>
    <p v-if="loadingBaggage" role="status">Cargando configuración…</p>
    <p v-if="baggageError" class="admin-error" role="alert">
      {{ baggageError }} <button type="button" class="admin-text-button" @click="refreshBaggage">Reintentar</button>
    </p>

    <div v-if="baggage" class="admin-form-grid">
      <CampoAdministracion label="Tipo" arrow :line-asset="line">
        <select v-model="activeKind" :disabled="saving">
          <option v-for="(label, key) in kinds" :key="key" :value="key">{{ label }}</option>
        </select>
      </CampoAdministracion>
      <CampoAdministracion v-if="activeKind === 'hold'" label="Cantidad máxima" :line-asset="line">
        <input v-model.number="pieces" type="number" min="0" max="2147483647" step="1" :disabled="saving" required>
      </CampoAdministracion>
      <InterruptorAdministracion v-else v-model="included" label="Incluye equipaje de cabina" :disabled="saving" class="admin-baggage-switch" />
    </div>
    <p v-if="errorGuardado" class="admin-error" role="alert">{{ errorGuardado }}</p>
    <div class="admin-actions">
      <button type="button" class="admin-button" :disabled="saving" @click="edit()">Cancelar</button>
      <button type="submit" class="admin-button primary" :disabled="!baggage || !dirty || !sesionAdministracion || saving">
        {{ saving ? 'Guardando…' : 'Guardar cambios' }}
      </button>
    </div>
  </form>

  <DialogoCambiosSinGuardar ref="guard" :dirty="dirty" :saving="saving" />
</template>
