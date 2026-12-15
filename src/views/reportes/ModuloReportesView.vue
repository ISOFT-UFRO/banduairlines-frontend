<script setup lang="ts">
import { ref } from 'vue'
import PanelReportesView from './PanelReportesView.vue'
import ReportesView from './ReportesView.vue'
import HistorialReportesView from './HistorialReportesView.vue'
import VerReporteView from './VerReporteView.vue'
import type { ReporteResumen } from '../../types/reportes/reportes'

defineProps<{ token?: string }>()

type Pantalla = 'panel' | 'filtros' | 'historial' | 'detalle'
const pantalla = ref<Pantalla>('panel')
const codigo = ref<number | null>(null)

function navegar(destino: Pantalla) {
  pantalla.value = destino
  if (destino !== 'detalle') codigo.value = null
  window.scrollTo(0, 0)
}

function abrirReporte(reporte: ReporteResumen) {
  codigo.value = reporte.codigo
  navegar('detalle')
}
</script>

<template>
  <PanelReportesView
    v-if="pantalla === 'panel'"
    @historial="navegar('historial')"
    @filtros="navegar('filtros')"
  />
  <ReportesView
    v-else-if="pantalla === 'filtros'"
    :token="token"
    @regresar="navegar('panel')"
  />
  <HistorialReportesView
    v-else-if="pantalla === 'historial'"
    @regresar="navegar('panel')"
    @ver-reporte="abrirReporte"
  />
  <VerReporteView
    v-else-if="pantalla === 'detalle' && codigo !== null"
    :key="codigo"
    :codigo="codigo"
    @volver="navegar('historial')"
  />
</template>
