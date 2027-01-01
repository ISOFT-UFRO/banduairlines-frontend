<script setup lang="ts">
import { ref } from 'vue'
import PanelReportesView from './PanelReportesView.vue'
import ReportesView from './ReportesView.vue'
import ReporteOperacionalView from './ReporteOperacionalView.vue'
import ReporteComercialView from './ReporteComercialView.vue'
import ReporteFinancieroView from './ReporteFinancieroView.vue'
import ReporteFidelizacionView from './ReporteFidelizacionView.vue'
import { usarTokenAdministrador } from '../../utils/reportes/comun'
import type { FiltroAplicadoReporte } from '../../utils/reportes/fechas'

const props = defineProps<{ token?: string }>()

type TipoReporteEspecializado = 'operacional' | 'comercial' | 'financiero' | 'fidelizacion'
type Pantalla = 'panel' | 'filtros' | TipoReporteEspecializado
const pantalla = ref<Pantalla>('panel')
const tipoEnFiltros = ref<TipoReporteEspecializado>('operacional')
const autoPdf = ref(false)
const filtrosPorReporte = ref<Partial<Record<TipoReporteEspecializado, FiltroAplicadoReporte>>>({})

const tokenSesion = usarTokenAdministrador(() => props.token)

function navegar(destino: Pantalla, conservarPdf = false) {
  if (!conservarPdf) autoPdf.value = false
  pantalla.value = destino
  window.scrollTo(0, 0)
}

function guardarFiltros(tipo: TipoReporteEspecializado, filtro: FiltroAplicadoReporte) {
  tipoEnFiltros.value = tipo
  filtrosPorReporte.value = {
    ...filtrosPorReporte.value,
    [tipo]: filtro,
  }
}

function abrirDesdeFiltros(
  tipo: TipoReporteEspecializado,
  filtro: FiltroAplicadoReporte,
  generarPdf = false,
) {
  guardarFiltros(tipo, filtro)
  autoPdf.value = generarPdf
  navegar(tipo, generarPdf)
}

function editarFiltrosDe(tipo: TipoReporteEspecializado) {
  tipoEnFiltros.value = tipo
  navegar('filtros')
}
</script>

<template>
  <div class="modulo-reportes">
    <PanelReportesView
      v-if="pantalla === 'panel'"
      :token="tokenSesion"
      @filtros="navegar('filtros')"
    />
    <ReportesView
      v-else-if="pantalla === 'filtros'"
      :token="tokenSesion"
      :tipo-inicial="tipoEnFiltros"
      :filtros-guardados="filtrosPorReporte"
      @regresar="navegar('panel')"
      @aplicar="guardarFiltros"
      @abrir="abrirDesdeFiltros"
    />
    <ReporteOperacionalView
      v-else-if="pantalla === 'operacional'"
      :token="tokenSesion"
      :filtros-iniciales="filtrosPorReporte.operacional"
      :auto-pdf="autoPdf"
      @volver="navegar('panel')"
      @editar-filtros="editarFiltrosDe('operacional')"
      @pdf-generado="autoPdf = false"
    />
    <ReporteComercialView
      v-else-if="pantalla === 'comercial'"
      :token="tokenSesion"
      :filtros-iniciales="filtrosPorReporte.comercial"
      :auto-pdf="autoPdf"
      @volver="navegar('panel')"
      @editar-filtros="editarFiltrosDe('comercial')"
      @pdf-generado="autoPdf = false"
    />
    <ReporteFinancieroView
      v-else-if="pantalla === 'financiero'"
      :token="tokenSesion"
      :filtros-iniciales="filtrosPorReporte.financiero"
      :auto-pdf="autoPdf"
      @volver="navegar('panel')"
      @editar-filtros="editarFiltrosDe('financiero')"
      @pdf-generado="autoPdf = false"
    />
    <ReporteFidelizacionView
      v-else-if="pantalla === 'fidelizacion'"
      :token="tokenSesion"
      :filtros-iniciales="filtrosPorReporte.fidelizacion"
      :auto-pdf="autoPdf"
      @volver="navegar('panel')"
      @editar-filtros="editarFiltrosDe('fidelizacion')"
      @pdf-generado="autoPdf = false"
    />
  </div>
</template>
