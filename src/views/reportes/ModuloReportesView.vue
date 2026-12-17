<script setup lang="ts">
import { computed, ref } from 'vue'
import PanelReportesView from './PanelReportesView.vue'
import ReportesView from './ReportesView.vue'
import HistorialReportesView from './HistorialReportesView.vue'
import VerReporteView from './VerReporteView.vue'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import type { ReporteResumen } from '../../types/reportes/reportes'

const props = defineProps<{ token?: string }>()

type Pantalla = 'panel' | 'filtros' | 'historial' | 'detalle'
const pantalla = ref<Pantalla>('panel')
const codigo = ref<number | null>(null)

const tokenSesion = computed(() => {
  if (props.token) return props.token
  if (usuarioActual.value?.rol !== 'ADMINISTRADOR') return undefined
  return obtenerSesion()?.credencialAcceso
})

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
    :token="tokenSesion"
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
