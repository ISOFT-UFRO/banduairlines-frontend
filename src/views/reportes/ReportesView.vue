<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import FooterReportes from '../../components/reportes/FooterReportes.vue'
import HeaderReportes from '../../components/reportes/HeaderReportes.vue'
import FiltrosReportes from '../../components/reportes/FiltrosReportes.vue'
import TarjetasMetricas from '../../components/reportes/TarjetasMetricas.vue'
import GraficosReportes from '../../components/reportes/GraficosReportes.vue'
import { obtenerEstadisticasComerciales } from '../../services/reportes/reportes.service.ts'
import { fechaLocal, semana } from '../../utils/reportes/fechas'
import type { EstadisticasComercialesResponse, FiltroReportesParams } from '../../types/reportes/reportes.types.ts'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string; destinoRegreso?: string }>()
const emit = defineEmits<{ regresar: [] }>()

const datos = ref<EstadisticasComercialesResponse | null>(null)
const cargando = ref(false)
const error = ref('')
const aviso = ref<string | null>(null)
const demo = ref(false)
const filtros = ref<FiltroReportesParams>({
  ...semana(fechaLocal(new Date())),
  agrupacion: 'SEMANAL',
})
let solicitud = 0

async function consultar(nuevos = filtros.value) {
  filtros.value = nuevos
  const id = ++solicitud
  demo.value = false
  datos.value = null
  error.value = ''
  cargando.value = true
  try {
    const respuesta = await obtenerEstadisticasComerciales(nuevos, props.token)
    if (id === solicitud) datos.value = respuesta
  } catch (e) {
    if (id === solicitud) error.value = e instanceof Error ? e.message : 'Error de consulta'
  } finally {
    if (id === solicitud) cargando.value = false
  }
}

function mostrarDemo() {
  ++solicitud
  cargando.value = false
  demo.value = true
  error.value = ''
  datos.value = {
    totalVentas: 120,
    ingresosTotales: 8400000,
    ocupacionAsientos: { asientosOcupados: 120, capacidadAsientos: 160, porcentajeOcupacion: 75 },
    serieTemporal: [{ periodo: 'Semana de ejemplo', totalVentas: 120, ingresosTotales: 8400000 }],
    rutasMasUtilizadas: [{ rutaId: 1, origenIata: 'SCL', destinoIata: 'ZCO', boletosVendidos: 120, porcentajeSobreTotal: 100 }],
    estadosReserva: [{ estado: 'CONFIRMADA', cantidad: 120, monto: 8400000 }],
    estadosPago: [{ estado: 'PAGADO', cantidad: 120, monto: 8400000 }],
    tiposPasajero: [{ tipo: 'ADULTO', cantidad: 120, proporcion: 100 }],
    tarifasYClases: [{ packTarifarioId: 1, packTarifarioNombre: 'Ejemplo', claseCabina: 'ECONOMY', cantidadBoletos: 120, ingresosGenerados: 8400000 }],
  }
}

function regresar() {
  emit('regresar')
  if (props.destinoRegreso) window.location.assign(props.destinoRegreso)
}

function manejarNavegacion(seccion: string) {
  if (seccion === 'Reportes') return
  aviso.value = `Navegación a la sección "${seccion}" pendiente de integración.`
}

function manejarPerfil() {
  aviso.value = 'Menú de cuenta de Administrador.'
}

onMounted(() => void consultar())
watch(() => props.token, () => void consultar())
</script>

<template>
  <div class="pagina-panel-reportes modulo-reportes">
    <HeaderReportes
      activo="Reportes"
      @navegar="manejarNavegacion"
      @perfil="manejarPerfil"
    />

    <main class="panel-reportes">
      <div class="panel-reportes__contenido">
        <div class="historial-reportes__barra-superior">
          <button type="button" class="boton-regresar" @click="regresar">
            <span aria-hidden="true">&lt;</span>
            <span>Regresar</span>
          </button>
        </div>

        <div v-if="aviso" class="alerta-info" role="status" aria-live="polite">
          <span>{{ aviso }}</span>
          <button
            type="button"
            class="alerta-info__cerrar"
            aria-label="Cerrar notificación"
            @click="aviso = null"
          >
            ×
          </button>
        </div>

        <header class="filtros-cabecera">
          <small class="filtros-cabecera__etiqueta">ADMINISTRACIÓN</small>
          <h1 class="panel-top__titulo">Estadísticas comerciales</h1>
          <p class="resumen-card__subtitulo">
            Consulta los resultados comerciales de BanduAirlines por semana.
          </p>
        </header>

        <FiltrosReportes :loading="cargando" @apply="consultar" />

        <div v-if="error" class="alerta-reportes alerta-reportes--error" role="alert">
          <span>{{ error }}</span>
          <button type="button" class="alerta-reportes__reintentar" @click="consultar()">
            Reintentar
          </button>
        </div>

        <div v-if="demo" class="alerta-reportes alerta-reportes--aviso" role="status">
          <span>Demostración: datos ficticios fijos, no corresponden a los filtros ni al backend.</span>
        </div>

        <div class="filtros-toolbar">
          <span v-if="cargando" role="status">Consultando…</span>
          <span v-else-if="!demo">Período solicitado: {{ filtros.fechaInicio }} — {{ filtros.fechaFin }}</span>
          <button
            v-if="!demo"
            type="button"
            class="boton-reporte boton-reporte--secundario"
            :disabled="cargando"
            @click="mostrarDemo"
          >
            Vista de demostración
          </button>
          <button
            v-else
            type="button"
            class="boton-reporte boton-reporte--secundario"
            @click="consultar()"
          >
            Volver a datos reales
          </button>
        </div>

        <TarjetasMetricas :datos="datos" />
        <GraficosReportes :datos="datos" />
      </div>
    </main>

    <FooterReportes />
  </div>
</template>
