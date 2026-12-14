<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import FooterReportes from '../components/FooterReportes.vue'
import HeaderReportes from '../components/HeaderReportes.vue'
import ModalEnviarReporte from '../components/ModalEnviarReporte.vue'
import TablaHistorialReportes from '../components/TablaHistorialReportes.vue'
import {
  ErrorReporte,
  enviarReporte,
  obtenerHistorialReportes,
  verificarReporteDisponible,
} from '../services/reportesService'
import type { ReporteResumen } from '../types/reportes'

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
  if (window.history.length > 1) {
    window.history.back()
  } else {
    notificacion.value = {
      tipo: 'info',
      texto: 'Acción "Regresar" ejecutada (en espera de integración con el enrutador global).',
    }
  }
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
  <div class="pagina-reportes">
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

<style scoped>
/* Anula el ancho fijo de la plantilla inicial de Vite en src/style.css */
:global(#app) {
  width: 100%;
  border-inline: 0;
}

.pagina-reportes {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100svh;
  background: #ffffff;
  color: #1c1c1c;
  text-align: left;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif;
}

.historial-reportes {
  flex: 1 0 auto;
  width: 100%;
  padding: 1.35rem 3.25rem 2.25rem;
  box-sizing: border-box;
}

.historial-reportes__contenido {
  width: 100%;
  margin: 0 auto;
}

.historial-reportes__barra-superior {
  margin-bottom: 1.15rem;
}

.boton-regresar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-width: 140px;
  height: 36px;
  padding: 0 1.35rem;
  border: 0;
  border-radius: 6px;
  background: #005ce6;
  color: #ffffff;
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease;
}

.boton-regresar:hover {
  background: #00378a;
}

.boton-regresar:focus-visible {
  outline: 2px solid #005ce6;
  outline-offset: 2px;
}

.alerta-reportes {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  border: 1px solid transparent;
  font-size: 0.875rem;
}

.alerta-reportes--exito {
  background: #effaf3;
  border-color: #b9dfca;
  color: #1c633b;
}

.alerta-reportes--info {
  background: #eff6ff;
  border-color: #bfdbfe;
  color: #00378a;
}

.alerta-reportes--error {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}

.alerta-reportes__acciones {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.alerta-reportes__cerrar {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1.15rem;
  line-height: 1;
  cursor: pointer;
  padding: 0.15rem 0.35rem;
}

.alerta-reportes__reintentar {
  border: 1px solid #dc2626;
  background: #ffffff;
  color: #991b1b;
  border-radius: 6px;
  padding: 0.3rem 0.75rem;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
}

@media (max-width: 640px) {
  .historial-reportes {
    padding: 1.15rem 1rem 2rem;
  }
}
</style>
