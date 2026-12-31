<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import PanelReportesView from './PanelReportesView.vue'
import ReportesView from './ReportesView.vue'
import ReporteOperacionalView from './ReporteOperacionalView.vue'
import ReporteComercialView from './ReporteComercialView.vue'
import ReporteFinancieroView from './ReporteFinancieroView.vue'
import ReporteFidelizacionView from './ReporteFidelizacionView.vue'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'

const props = defineProps<{ token?: string }>()
defineEmits<{ 'request-login': [] }>()

type Pantalla = 'panel' | 'filtros' | 'operacional' | 'comercial' | 'financiero' | 'fidelizacion'
const pantalla = ref<Pantalla>('panel')
const tokenCompartido = ref<string | undefined>()

async function sincronizarTokenCompartido() {
  tokenCompartido.value = await obtenerCredencial().catch(() => undefined)
}

onMounted(() => {
  void sincronizarTokenCompartido()
  window.addEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
})

onBeforeUnmount(() => {
  window.removeEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
})

const tokenSesion = computed(() => {
  if (props.token) return props.token
  if (usuarioActual.value) {
    return usuarioActual.value.rol === 'ADMINISTRADOR' ? obtenerSesion()?.credencialAcceso : undefined
  }
  return tokenCompartido.value
})

function navegar(destino: Pantalla) {
  pantalla.value = destino
  window.scrollTo(0, 0)
}
</script>

<template>
  <div class="modulo-reportes">
    <PanelReportesView
      v-if="pantalla === 'panel'"
      :token="tokenSesion"
      @operacional="navegar('operacional')"
      @comercial="navegar('comercial')"
      @financiero="navegar('financiero')"
      @fidelizacion="navegar('fidelizacion')"
      @filtros="navegar('filtros')"
    />
    <ReportesView
      v-else-if="pantalla === 'filtros'"
      :token="tokenSesion"
      @regresar="navegar('panel')"
      @abrir="navegar"
    />
    <ReporteOperacionalView
      v-else-if="pantalla === 'operacional'"
      :token="tokenSesion"
      @volver="navegar('panel')"
    />
    <ReporteComercialView
      v-else-if="pantalla === 'comercial'"
      :token="tokenSesion"
      @volver="navegar('panel')"
    />
    <ReporteFinancieroView
      v-else-if="pantalla === 'financiero'"
      :token="tokenSesion"
      @volver="navegar('panel')"
    />
    <ReporteFidelizacionView
      v-else-if="pantalla === 'fidelizacion'"
      :token="tokenSesion"
      @volver="navegar('panel')"
    />
  </div>
</template>
