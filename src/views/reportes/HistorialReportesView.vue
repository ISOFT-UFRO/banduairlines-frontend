<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import FooterReportes from '../../components/reportes/FooterReportes.vue'
import HeaderReportes from '../../components/reportes/HeaderReportes.vue'
import ModalEnviarReporte from '../../components/reportes/ModalEnviarReporte.vue'
import TablaHistorialReportes from '../../components/reportes/TablaHistorialReportes.vue'
import {
  ErrorReporte,
  enviarReporte,
  obtenerHistorialReportes,
  verificarReporteDisponible,
} from '../../services/reportes/reportesService'
import type { ReporteResumen } from '../../types/reportes/reportes'
import '../../styles/reportes.css'

type TipoMensaje = 'exito' | 'info' | 'error'

interface Notificacion {
  tipo: TipoMensaje
  texto: string
  reintentable?: boolean
}

const emit = defineEmits<{
  regresar: []
  verReporte: [reporte: ReporteResumen]
}>()

const reportes = ref<ReporteResumen[]>([])
const cargando = ref(false)
const errorCarga = ref<string | null>(null)
const notificacion = ref<Notificacion | null>(null)
const alertaRef = ref<HTMLElement | null>(null)

const modalEnvioAbierto = ref(false)
const reporteSeleccionado = ref<ReporteResumen | null>(null)
const codigoEnviando = ref<number | null>(null)
const codigoCargandoVer = ref<number | null>(null)
const reporteParaReintentar = ref<ReporteResumen | null>(null)

async function cargarReportes() {
  cargando.value = true
  errorCarga.value = null

  try {
    reportes.value = await obtenerHistorialReportes()
  } catch {
    errorCarga.value = 'No se pudo cargar el historial de reportes. Intenta nuevamente.'
  } finally {
    cargando.value = false
  }
}

function manejarRegresar() {
  emit('regresar')
}

function manejarNavegacion(seccion: string) {
  if (seccion === 'Reportes') return
  notificacion.value = {
    tipo: 'info',
    texto: `Navegación a "${seccion}" pendiente de integración con el enrutador global.`,
  }
}

function manejarPerfil() {
  notificacion.value = {
    tipo: 'info',
    texto: 'Menú de perfil Administrador pendiente de integración con el módulo de cuentas.',
  }
}

async function mostrarNotificacion(nueva: Notificacion) {
  notificacion.value = nueva
  await nextTick()
  alertaRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

async function manejarVer(reporte: ReporteResumen) {
  codigoCargandoVer.value = reporte.codigo
  reporteParaReintentar.value = null

  try {
    const disponible = await verificarReporteDisponible(reporte.codigo)
    emit('verReporte', disponible)
    await mostrarNotificacion({
      tipo: 'exito',
      texto: `Reporte #${disponible.codigo} (${disponible.fecha}) cargado correctamente.`,
    })
  } catch (error) {
    if (error instanceof ErrorReporte) {
      if (error.tipo === 'carga') {
        reporteParaReintentar.value = reporte
      }
      await mostrarNotificacion({
        tipo: 'error',
        texto: error.message,
        reintentable: error.tipo === 'carga',
      })
    } else {
      reporteParaReintentar.value = reporte
      await mostrarNotificacion({
        tipo: 'error',
        texto: `No se pudo cargar el reporte #${reporte.codigo} correctamente. Intenta nuevamente.`,
        reintentable: true,
      })
    }
  } finally {
    codigoCargandoVer.value = null
  }
}

function cerrarNotificacion() {
  notificacion.value = null
  reporteParaReintentar.value = null
}

function reintentarVerReporte() {
  if (!reporteParaReintentar.value) return
  void manejarVer(reporteParaReintentar.value)
}

function abrirModalEnvio(reporte: ReporteResumen) {
  reporteSeleccionado.value = reporte
  modalEnvioAbierto.value = true
}

function cerrarModalEnvio() {
  modalEnvioAbierto.value = false
  reporteSeleccionado.value = null
}

async function confirmarEnvio(correoDestino: string) {
  if (!reporteSeleccionado.value) return

  const reporte = reporteSeleccionado.value
  codigoEnviando.value = reporte.codigo

  try {
    const resultado = await enviarReporte({
      codigo: reporte.codigo,
      correoDestino,
    })
    notificacion.value = {
      tipo: 'exito',
      texto: resultado.mensaje,
    }
    cerrarModalEnvio()
  } catch {
    notificacion.value = {
      tipo: 'error',
      texto: `No se pudo enviar el reporte #${reporte.codigo}. Intenta nuevamente.`,
    }
  } finally {
    codigoEnviando.value = null
  }
}

onMounted(() => {
  void cargarReportes()
})
</script>

<template>
  <div class="pagina-reportes modulo-reportes">
    <HeaderReportes
      activo="Reportes"
      @navegar="manejarNavegacion"
      @perfil="manejarPerfil"
    />

    <main class="historial-reportes">
      <div class="historial-reportes__contenido">
        <div class="historial-reportes__barra-superior">
          <button
            type="button"
            class="boton-regresar"
            @click="manejarRegresar"
          >
            <span aria-hidden="true">&lt;</span>
            <span>Regresar</span>
          </button>
        </div>

        <div
          v-if="notificacion"
          ref="alertaRef"
          class="alerta-reportes"
          :class="`alerta-reportes--${notificacion.tipo}`"
          :role="notificacion.tipo === 'error' ? 'alert' : 'status'"
          aria-live="polite"
        >
          <span>{{ notificacion.texto }}</span>
          <div class="alerta-reportes__acciones">
            <button
              v-if="notificacion.reintentable && reporteParaReintentar"
              type="button"
              class="alerta-reportes__reintentar"
              @click="reintentarVerReporte"
            >
              Reintentar
            </button>
            <button
              type="button"
              class="alerta-reportes__cerrar"
              aria-label="Cerrar notificación"
              @click="cerrarNotificacion"
            >
              ×
            </button>
          </div>
        </div>

        <div
          v-if="errorCarga"
          class="alerta-reportes alerta-reportes--error"
          role="alert"
        >
          <span>{{ errorCarga }}</span>
          <button
            type="button"
            class="alerta-reportes__reintentar"
            @click="cargarReportes"
          >
            Reintentar
          </button>
        </div>

        <TablaHistorialReportes
          v-else
          :reportes="reportes"
          :cargando="cargando"
          :codigo-enviando="codigoEnviando"
          :codigo-cargando-ver="codigoCargandoVer"
          @ver="manejarVer"
          @enviar="abrirModalEnvio"
        />
      </div>

      <ModalEnviarReporte
        :abierto="modalEnvioAbierto"
        :reporte="reporteSeleccionado"
        :enviando="codigoEnviando !== null"
        @cerrar="cerrarModalEnvio"
        @confirmar="confirmarEnvio"
      />
    </main>

    <FooterReportes />
  </div>
</template>
