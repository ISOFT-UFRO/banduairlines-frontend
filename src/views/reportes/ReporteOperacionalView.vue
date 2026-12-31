<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import {
  calcularRangoPeriodo,
  obtenerReporteOperacional,
} from '../../services/reportes/reporteOperacionalService'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'
import {
  agruparSerieTemporal,
  detectarPeriodoInicial,
  etiquetaPeriodoAplicado,
  etiquetaRangoGrafico,
  imprimirReportePdf,
  textoGranularidad,
  type FiltroAplicadoReporte,
} from '../../utils/reportes/fechas'
import type {
  ClaseCabinaOperacional,
  PeriodoOperacional,
  ReporteOperacionalResponse,
} from '../../types/reportes/reporteOperacional'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string; filtrosIniciales?: FiltroAplicadoReporte; autoPdf?: boolean }>()
const emit = defineEmits<{
  volver: []
  'editar-filtros': []
  'pdf-generado': []
  'request-login': []
}>()

const route = inject(routeLocationKey, null)
const router = inject(routerKey, null)

const inicioPeriodo = detectarPeriodoInicial(
  props.filtrosIniciales?.desde,
  props.filtrosIniciales?.hasta,
  calcularRangoPeriodo,
)
const periodo = ref<PeriodoOperacional | 'custom'>(inicioPeriodo.periodo)
const rangoPersonalizado = ref(inicioPeriodo.rangoPersonalizado)
const rutaId = ref<number | ''>(props.filtrosIniciales?.rutaId ?? '')
const claseCabina = ref<ClaseCabinaOperacional>(props.filtrosIniciales?.claseCabina ?? '')

const datos = ref<ReporteOperacionalResponse | null>(null)
const cargando = ref(false)
const error = ref('')
const aviso = ref<string | null>(null)
const indiceHover = ref<number | null>(null)
const lienzoGrafico = ref<HTMLElement | null>(null)
const tokenCompartido = ref<string | undefined>()

let solicitud = 0

const tokenEfectivo = computed(() => {
  if (props.token) return props.token
  if (usuarioActual.value) {
    return usuarioActual.value.rol === 'ADMINISTRADOR' ? obtenerSesion()?.credencialAcceso : undefined
  }
  return tokenCompartido.value
})

const rangoEfectivo = computed(() =>
  periodo.value === 'custom' && rangoPersonalizado.value
    ? rangoPersonalizado.value
    : calcularRangoPeriodo(periodo.value === 'custom' ? '30d' : periodo.value),
)

const etiquetasFiltros = computed(() => {
  const chips = [etiquetaPeriodoAplicado(rangoEfectivo.value.desde, rangoEfectivo.value.hasta)]
  if (typeof rutaId.value === 'number') {
    chips.push(`Ruta: ${props.filtrosIniciales?.rutaEtiqueta ?? `#${rutaId.value}`}`)
  } else {
    chips.push('Ruta: Todas')
  }
  chips.push(`Cabina: ${claseCabina.value || 'Todas'}`)
  return chips
})

const ANCHO_SVG = 640
const ALTO_SVG = 190
const PAD_IZQ = 42
const PAD_DER = 36
const PAD_SUP = 18
const PAD_INF = 18
const MAX_RETRASO_MIN = 20

const ETIQUETA_ESTADO: Record<string, { texto: string; clase: string }> = {
  ATERRIZADO: { texto: 'Aterrizado', clase: 'aterrizado' },
  PROGRAMADO: { texto: 'Programado', clase: 'programado' },
  EN_VUELO: { texto: 'En Vuelo', clase: 'en_vuelo' },
  RETRASADO: { texto: 'Retrasado', clase: 'retrasado' },
  CANCELADO: { texto: 'Cancelado', clase: 'cancelado' },
  EMBARCANDO: { texto: 'Embarcando', clase: 'embarcando' },
  DESPEGADO: { texto: 'Despegado', clase: 'despegado' },
}

function formatearEntero(valor: number): string {
  return new Intl.NumberFormat('es-CL').format(valor)
}

type EstadoDelta = 'exito' | 'negativo' | 'neutro'

function formatearDelta(
  actual: number,
  valor: number | null,
  modo: 'porcentaje' | 'entero',
): { texto: string; anterior: string; estado: EstadoDelta } {
  if (valor === null) {
    return { texto: 'Sin período previo', anterior: '', estado: 'neutro' }
  }

  if (modo === 'porcentaje') {
    const anterior = Math.max(0, Math.min(100, actual - valor))
    const estado: EstadoDelta = valor === 0 ? 'neutro' : valor > 0 ? 'exito' : 'negativo'
    const signo = valor > 0 ? '+' : ''
    return {
      anterior: `${anterior.toFixed(1)}%`,
      texto: `${signo}${valor.toFixed(1)}%`,
      estado,
    }
  }

  const factor = 1 + valor / 100
  if (factor <= 0.0001) {
    return {
      anterior: '',
      texto: `${valor > 0 ? '+' : ''}${valor.toFixed(1)}%`,
      estado: valor === 0 ? 'neutro' : valor > 0 ? 'exito' : 'negativo',
    }
  }

  const anterior = Math.max(0, Math.round(actual / factor))
  const diferencia = actual - anterior
  const estado: EstadoDelta = diferencia === 0 ? 'neutro' : diferencia > 0 ? 'exito' : 'negativo'
  const signo = diferencia > 0 ? '+' : ''
  return {
    anterior: formatearEntero(anterior),
    texto: `${signo}${formatearEntero(diferencia)}`,
    estado,
  }
}

function construirSparkline(valores: number[]): string {
  if (valores.length === 0) return ''
  if (valores.length === 1) return '2,11 58,11'
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const rango = max - min
  return valores
    .map((valor, i) => {
      const x = 2 + (i / (valores.length - 1)) * 56
      const y = rango === 0 ? 11 : 19 - ((valor - min) / rango) * 16
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

async function sincronizarTokenCompartido() {
  tokenCompartido.value = await obtenerCredencial().catch(() => undefined)
}

async function consultar() {
  const id = ++solicitud
  error.value = ''
  cargando.value = true
  indiceHover.value = null

  const { desde, hasta } = periodo.value === 'custom' && rangoPersonalizado.value
    ? rangoPersonalizado.value
    : calcularRangoPeriodo(periodo.value === 'custom' ? '30d' : periodo.value)
  try {
    const respuesta = await obtenerReporteOperacional(
      {
        periodo: periodo.value === 'custom' ? '30d' : periodo.value,
        desde,
        hasta,
        ...(typeof rutaId.value === 'number' ? { rutaId: rutaId.value } : {}),
        ...(claseCabina.value ? { claseCabina: claseCabina.value } : {}),
      },
      tokenEfectivo.value,
    )
    if (id === solicitud) {
      datos.value = respuesta
      if (props.autoPdf) {
        imprimirReportePdf(() => emit('pdf-generado'))
      }
    }
  } catch (e) {
    if (id === solicitud) {
      datos.value = null
      error.value = e instanceof Error ? e.message : 'No se pudo consultar el reporte operacional.'
    }
  } finally {
    if (id === solicitud) cargando.value = false
  }
}

function manejarVolver() {
  emit('volver')
  if (route?.name === 'reportes-operacional' && router) {
    void router.push({ name: 'reportes' })
  }
}

function exportarPdf() {
  if (!datos.value) return
  imprimirReportePdf()
}

// --- Geometría del gráfico combinado (barras de retraso + línea OTP) ---
interface PuntoOperacionalAcumulado {
  fecha: string
  fechaEtiqueta: string
  puntualidadOtpPct: number
  retrasoPromedioMin: number
  vuelosOperados: number
  pasajeros: number
  _sumOtp: number
  _sumRet: number
  _pesoVuelos: number
  _sumOtpSimple: number
  _sumRetSimple: number
  _registros: number
}

const serieAgrupada = computed(() =>
  agruparSerieTemporal<NonNullable<ReporteOperacionalResponse['evolucionDiaria']>[number], PuntoOperacionalAcumulado>(
    datos.value?.evolucionDiaria ?? [],
    rangoEfectivo.value.desde,
    rangoEfectivo.value.hasta,
    (clave, etiqueta) => ({
      fecha: clave,
      fechaEtiqueta: etiqueta,
      puntualidadOtpPct: 0,
      retrasoPromedioMin: 0,
      vuelosOperados: 0,
      pasajeros: 0,
      _sumOtp: 0,
      _sumRet: 0,
      _pesoVuelos: 0,
      _sumOtpSimple: 0,
      _sumRetSimple: 0,
      _registros: 0,
    }),
    (dest, item) => {
      dest.vuelosOperados += item.vuelosOperados
      dest.pasajeros += item.pasajeros
      if (item.vuelosOperados > 0) {
        dest._sumOtp += item.puntualidadOtpPct * item.vuelosOperados
        dest._sumRet += item.retrasoPromedioMin * item.vuelosOperados
        dest._pesoVuelos += item.vuelosOperados
      }
      dest._sumOtpSimple += item.puntualidadOtpPct
      dest._sumRetSimple += item.retrasoPromedioMin
      dest._registros += 1
    },
    (dest) => {
      if (dest._pesoVuelos > 0) {
        dest.puntualidadOtpPct = dest._sumOtp / dest._pesoVuelos
        dest.retrasoPromedioMin = dest._sumRet / dest._pesoVuelos
      } else if (dest._registros > 0) {
        dest.puntualidadOtpPct = dest._sumOtpSimple / dest._registros
        dest.retrasoPromedioMin = dest._sumRetSimple / dest._registros
      }
    },
  ),
)

const barrasYLineas = computed(() => {
  const serie = serieAgrupada.value.items
  const n = serie.length
  if (!n) return []

  const anchoUtil = ANCHO_SVG - PAD_IZQ - PAD_DER
  const altoUtil = ALTO_SVG - PAD_SUP - PAD_INF
  const paso = anchoUtil / n
  const anchoBarra = Math.max(4, Math.min(28, paso * 0.55))

  return serie.map((item, i) => {
    const cx = PAD_IZQ + paso * i + paso / 2
    const yOtp = PAD_SUP + (1 - Math.min(100, Math.max(0, item.puntualidadOtpPct)) / 100) * altoUtil
    const altoBarra = (Math.min(MAX_RETRASO_MIN, Math.max(0, item.retrasoPromedioMin)) / MAX_RETRASO_MIN) * altoUtil
    const yBarra = PAD_SUP + altoUtil - altoBarra
    return {
      ...item,
      cx,
      xBarra: cx - anchoBarra / 2,
      anchoBarra,
      yBarra,
      altoBarra,
      yOtp,
    }
  })
})

const trazoOtp = computed(() => {
  const pts = barrasYLineas.value
  if (!pts.length) return ''
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.yOtp.toFixed(1)}`).join(' ')
})

const indiceDefecto = computed(() => {
  const pts = barrasYLineas.value
  if (!pts.length) return -1
  return Math.max(0, Math.floor(pts.length * 0.65))
})

const indiceActivo = computed(() => indiceHover.value ?? indiceDefecto.value)
const puntoActivo = computed(() => (indiceActivo.value >= 0 ? barrasYLineas.value[indiceActivo.value] : undefined))

const etiquetasEjeX = computed(() => {
  const pts = barrasYLineas.value
  const n = pts.length
  if (!n) return []
  const total = Math.min(7, n)
  const indices: number[] = []
  if (total === 1) {
    indices.push(0)
  } else {
    for (let k = 0; k < total; k++) {
      indices.push(Math.round((k * (n - 1)) / (total - 1)))
    }
  }
  return indices.map((idx) => ({
    texto: pts[idx].fechaEtiqueta,
    izquierda: (pts[idx].cx / ANCHO_SVG) * 100,
  }))
})

function alMoverGrafico(evento: MouseEvent) {
  const el = lienzoGrafico.value
  const n = barrasYLineas.value.length
  if (!el || !n) return
  const rect = el.getBoundingClientRect()
  const xSvg = ((evento.clientX - rect.left) / rect.width) * ANCHO_SVG
  const anchoUtil = ANCHO_SVG - PAD_IZQ - PAD_DER
  const idx = Math.floor(((xSvg - PAD_IZQ) / anchoUtil) * n)
  indiceHover.value = Math.min(n - 1, Math.max(0, idx))
}

function alSalirGrafico() {
  indiceHover.value = null
}

// --- Donut de Desglose por Estado de Vuelos ---
const RADIO_DONUT = 54
const CIRCUNFERENCIA = 2 * Math.PI * RADIO_DONUT

const estadosNormalizados = computed(() =>
  (datos.value?.desgloseEstados ?? []).map((item) => {
    const meta = ETIQUETA_ESTADO[item.estado] ?? { texto: item.estado, clase: 'programado' }
    return {
      ...item,
      etiqueta: meta.texto,
      clave: meta.clase,
    }
  }),
)

const segmentosDonut = computed(() => {
  const activos = estadosNormalizados.value.filter((e) => e.porcentaje > 0)
  const total = activos.reduce((acc, e) => acc + e.porcentaje, 0) || 100
  let acumulado = 0
  return activos.map((estado) => {
    const fraccion = estado.porcentaje / total
    const longitud = Math.max(0, fraccion * CIRCUNFERENCIA - 2)
    const offset = -acumulado * CIRCUNFERENCIA
    acumulado += fraccion
    return {
      ...estado,
      dasharray: `${longitud.toFixed(2)} ${CIRCUNFERENCIA.toFixed(2)}`,
      dashoffset: offset.toFixed(2),
    }
  })
})

const maxMinutosRetraso = computed(() => {
  const lista = datos.value?.motivosRetraso ?? []
  return Math.max(1, ...lista.map((m) => m.minutosAcumulados))
})

const deltaOtp = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.puntualidadOtpPct, datos.value.kpis.deltaPuntualidadOtpPct, 'porcentaje')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaOcupacion = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.ocupacionPct, datos.value.kpis.deltaOcupacionPct, 'porcentaje')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaVuelos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.vuelosOperados, datos.value.kpis.deltaVuelosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaPasajeros = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.pasajerosTransportados, datos.value.kpis.deltaPasajerosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)

const puntosSparkVuelos = computed(() =>
  construirSparkline(serieAgrupada.value.items.map((d) => d.vuelosOperados)),
)
const puntosSparkPasajeros = computed(() =>
  construirSparkline(serieAgrupada.value.items.map((d) => d.pasajeros)),
)

watch(tokenEfectivo, () => {
  void consultar()
})

onMounted(async () => {
  await sincronizarTokenCompartido()
  window.addEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
  void consultar()
})

onBeforeUnmount(() => {
  window.removeEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
})
</script>

<template>
  <div class="pagina-ver-reporte modulo-reportes">
    <div class="ver-reporte">
      <div class="ver-reporte__contenido">
        <div class="ver-reporte__barra-superior">
          <button
            type="button"
            class="boton-volver"
            @click="manejarVolver"
          >
            <span aria-hidden="true">&lt;</span>
            <span>Volver al panel</span>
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

        <div v-if="error" class="alerta-reportes alerta-reportes--error" role="alert">
          <span>{{ error }}</span>
          <button type="button" class="alerta-reportes__reintentar" @click="consultar">
            Reintentar
          </button>
        </div>

        <section class="reporte-tarjeta op-reporte" aria-label="Reporte Operacional">
          <!-- Cabecera con filtros y exportar -->
          <header class="op-cabecera">
            <h1 class="op-cabecera__titulo">Reporte Operacional</h1>

            <div class="op-controles">
              <span v-for="chip in etiquetasFiltros" :key="chip" class="db-rango-chip">
                {{ chip }}
              </span>

              <button type="button" class="db-btn-secundario" @click="emit('editar-filtros')">
                Cambiar filtros
              </button>

              <button type="button" class="btn-primario op-btn-exportar" :disabled="!datos" @click="exportarPdf">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M4 15.5h12" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span>Exportar PDF</span>
              </button>
            </div>
          </header>

          <div v-if="cargando" class="reporte-estado" role="status" aria-live="polite">
            Consultando reporte operacional...
          </div>

          <template v-else-if="datos">
            <!-- Fila de 5 KPIs -->
            <section class="op-kpis" aria-label="Indicadores operacionales clave">
              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Puntualidad General</span>
                <strong class="op-kpi__valor">{{ datos.kpis.puntualidadOtpPct.toFixed(1) }}%</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaOtp.anterior" class="op-kpi__sub">
                      {{ deltaOtp.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaOtp.estado}`">
                      {{ deltaOtp.texto }}
                    </span>
                  </div>
                  <div class="op-semaforo" aria-hidden="true">
                    <span class="op-semaforo__rojo" />
                    <span class="op-semaforo__amarillo" />
                    <span class="op-semaforo__verde" />
                    <span class="op-semaforo__aguja" :style="{ left: `${Math.min(95, Math.max(0, datos.kpis.puntualidadOtpPct))}%` }" />
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Ocupación Promedio</span>
                <strong class="op-kpi__valor">{{ datos.kpis.ocupacionPct.toFixed(1) }}%</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaOcupacion.anterior" class="op-kpi__sub">
                      {{ deltaOcupacion.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaOcupacion.estado}`">
                      {{ deltaOcupacion.texto }}
                    </span>
                  </div>
                  <div class="op-minibarra" aria-hidden="true">
                    <div class="op-minibarra__relleno" :style="{ width: `${Math.min(100, Math.max(0, datos.kpis.ocupacionPct))}%` }" />
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Vuelos Operados</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.vuelosOperados) }}</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaVuelos.anterior" class="op-kpi__sub">
                      {{ deltaVuelos.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaVuelos.estado}`">
                      {{ deltaVuelos.texto }}
                    </span>
                  </div>
                  <svg class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline v-if="puntosSparkVuelos" :points="puntosSparkVuelos" class="op-spark__azul" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Pasajeros Transportados</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.pasajerosTransportados) }}</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaPasajeros.anterior" class="op-kpi__sub">
                      {{ deltaPasajeros.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaPasajeros.estado}`">
                      {{ deltaPasajeros.texto }}
                    </span>
                  </div>
                  <svg class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline v-if="puntosSparkPasajeros" :points="puntosSparkPasajeros" class="op-spark__verde" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Estado de Flota</span>
                <strong class="op-kpi__valor op-kpi__valor--compacto">
                  {{ datos.kpis.flota.activas }} Activas / {{ datos.kpis.flota.mantenimiento }} Mantenimiento<template v-if="datos.kpis.flota.retiradas > 0"> / {{ datos.kpis.flota.retiradas }} Retiradas</template>
                </strong>
                <div class="op-kpi__pie">
                  <span class="op-kpi__sub">{{ datos.kpis.flota.total }} Aeronaves Totales</span>
                  <div class="op-minibarra" aria-hidden="true">
                    <div
                      class="op-minibarra__relleno"
                      :style="{
                        width: datos.kpis.flota.total > 0
                          ? `${(datos.kpis.flota.activas / datos.kpis.flota.total) * 100}%`
                          : '0%',
                      }"
                    />
                  </div>
                </div>
              </article>
            </section>

            <!-- Fila media: Gráfico evolución diaria + Desglose por Estado -->
            <div class="op-grid-medio">
              <section class="op-card" aria-labelledby="titulo-evolucion-otp">
                <div class="op-card__cabecera">
                  <h2 id="titulo-evolucion-otp" class="op-card__titulo">
                    Evolución de Puntualidad y Retrasos {{ textoGranularidad(serieAgrupada.granularidad, 'mp') }} · {{
                      etiquetaRangoGrafico(rangoEfectivo.desde, rangoEfectivo.hasta)
                    }}
                  </h2>

                  <div class="resumen-card__leyenda">
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--otp" />
                      Puntualidad OTP
                    </span>
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--retraso" />
                      Retraso Promedio
                    </span>
                  </div>
                </div>

                <p v-if="barrasYLineas.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="op-combo">
                  <div
                    ref="lienzoGrafico"
                    class="op-combo__lienzo"
                    @mousemove="alMoverGrafico"
                    @mouseleave="alSalirGrafico"
                  >
                    <svg
                      :viewBox="`0 0 ${ANCHO_SVG} ${ALTO_SVG}`"
                      class="grafico__svg"
                      role="img"
                      aria-label="Evolución diaria de puntualidad OTP y retraso promedio"
                    >
                      <g v-for="pct in [0, 25, 50, 75, 100]" :key="pct">
                        <line
                          :x1="PAD_IZQ"
                          :x2="ANCHO_SVG - PAD_DER"
                          :y1="PAD_SUP + (1 - pct / 100) * (ALTO_SVG - PAD_SUP - PAD_INF)"
                          :y2="PAD_SUP + (1 - pct / 100) * (ALTO_SVG - PAD_SUP - PAD_INF)"
                          class="op-gridline"
                        />
                        <text
                          :x="PAD_IZQ - 6"
                          :y="PAD_SUP + (1 - pct / 100) * (ALTO_SVG - PAD_SUP - PAD_INF) + 3"
                          class="op-ejey op-ejey--izq"
                        >
                          {{ pct }}%
                        </text>
                        <text
                          :x="ANCHO_SVG - PAD_DER + 6"
                          :y="PAD_SUP + (1 - pct / 100) * (ALTO_SVG - PAD_SUP - PAD_INF) + 3"
                          class="op-ejey op-ejey--der"
                        >
                          {{ Math.round((pct / 100) * MAX_RETRASO_MIN) }}
                        </text>
                      </g>

                      <rect
                        v-if="puntoActivo"
                        :x="puntoActivo.cx - Math.max(8, puntoActivo.anchoBarra / 2 + 2)"
                        :y="PAD_SUP"
                        :width="Math.max(16, puntoActivo.anchoBarra + 4)"
                        :height="ALTO_SVG - PAD_SUP - PAD_INF"
                        class="op-banda-activa"
                      />

                      <rect
                        v-for="(bar, idx) in barrasYLineas"
                        :key="bar.fecha"
                        :x="bar.xBarra"
                        :y="bar.yBarra"
                        :width="bar.anchoBarra"
                        :height="bar.altoBarra"
                        rx="2"
                        class="op-barra-retraso"
                        :class="{ 'op-barra-retraso--activa': idx === indiceActivo }"
                      />

                      <path :d="trazoOtp" class="op-linea-otp" />

                      <circle
                        v-for="(pt, idx) in barrasYLineas"
                        :key="`pt-${pt.fecha}`"
                        :cx="pt.cx"
                        :cy="pt.yOtp"
                        :r="idx === indiceActivo ? 4 : 2.5"
                        class="op-punto-otp"
                        :class="{ 'op-punto-otp--activo': idx === indiceActivo }"
                      />
                    </svg>

                    <div
                      v-if="puntoActivo"
                      class="grafico__tooltip op-tooltip"
                      :style="{
                        left: `${(puntoActivo.cx / ANCHO_SVG) * 100}%`,
                        top: `${(puntoActivo.yOtp / ALTO_SVG) * 100}%`,
                      }"
                    >
                      <strong>
                        {{ puntoActivo.fechaEtiqueta }} ·
                        {{
                          puntoActivo.vuelosOperados === 0
                            ? 'Sin operación'
                            : `${puntoActivo.puntualidadOtpPct.toFixed(1)}% OTP | ${Math.round(puntoActivo.retrasoPromedioMin)} min promedio`
                        }}
                      </strong>
                    </div>
                  </div>

                  <div class="grafico__ejes" aria-hidden="true">
                    <span
                      v-for="etiqueta in etiquetasEjeX"
                      :key="etiqueta.texto"
                      class="grafico__eje-x"
                      :style="{ left: `${etiqueta.izquierda}%` }"
                    >
                      {{ etiqueta.texto }}
                    </span>
                  </div>
                </div>
              </section>

              <section class="op-card" aria-labelledby="titulo-estado-vuelos">
                <h2 id="titulo-estado-vuelos" class="op-card__titulo op-card__titulo--espacio">
                  Desglose por Estado de Vuelos
                </h2>

                <p v-if="estadosNormalizados.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="op-donut-wrap">
                  <svg class="op-donut" viewBox="0 0 140 140" role="img" aria-label="Desglose porcentual por estado de vuelos">
                    <g transform="rotate(-90 70 70)">
                      <circle
                        v-for="seg in segmentosDonut"
                        :key="seg.estado"
                        cx="70"
                        cy="70"
                        :r="RADIO_DONUT"
                        fill="none"
                        stroke-width="24"
                        :stroke-dasharray="seg.dasharray"
                        :stroke-dashoffset="seg.dashoffset"
                        :class="`op-seg--${seg.clave}`"
                      />
                    </g>
                  </svg>

                  <ul class="op-donut-lista">
                    <li v-for="estado in estadosNormalizados" :key="estado.estado" class="op-donut-item">
                      <span class="leyenda-punto" :class="`op-dot--${estado.clave}`" />
                      <span>
                        {{ estado.etiqueta }}: {{ estado.porcentaje.toFixed(1).replace(/\.0$/, '') }}% · {{ formatearEntero(estado.cantidad) }} vuelos
                      </span>
                    </li>
                  </ul>
                </div>
              </section>
            </div>

            <!-- Fila inferior: Rendimiento por Ruta + Motivos de Retraso -->
            <div class="op-grid-inferior">
              <section class="op-card" aria-labelledby="titulo-rendimiento-rutas">
                <h2 id="titulo-rendimiento-rutas" class="op-card__titulo op-card__titulo--espacio">
                  Rendimiento Operacional por Ruta
                </h2>

                <p v-if="datos.rendimientoPorRuta.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="tabla-rutas__contenedor">
                  <table class="tabla-rutas op-tabla-rutas">
                    <thead>
                      <tr class="tabla-rutas__encabezado">
                        <th scope="col" class="tabla-rutas__th">Ruta</th>
                        <th scope="col" class="tabla-rutas__th">Origen/Destino</th>
                        <th scope="col" class="tabla-rutas__th">Vuelos</th>
                        <th scope="col" class="tabla-rutas__th">Ocupación %</th>
                        <th scope="col" class="tabla-rutas__th">Pasajeros</th>
                        <th scope="col" class="tabla-rutas__th">Puntualidad OTP</th>
                        <th scope="col" class="tabla-rutas__th">Retraso Promedio</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in datos.rendimientoPorRuta" :key="item.rutaId" class="tabla-rutas__fila">
                        <td class="tabla-rutas__td op-celda-fuerte">{{ item.rutaIata }}</td>
                        <td class="tabla-rutas__td">{{ item.origenDestino }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ item.vuelos }} vuelos</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ item.ocupacionPct.toFixed(1) }}%</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearEntero(item.pasajeros) }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ item.puntualidadOtpPct.toFixed(1) }}%</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ Math.round(item.retrasoPromedioMin) }} min</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section class="op-card" aria-labelledby="titulo-motivos-retraso">
                <h2 id="titulo-motivos-retraso" class="op-card__titulo op-card__titulo--espacio">
                  Alertas de Estado y Motivos de Retraso
                </h2>

                <h3 class="op-subtitulo">Principales Motivos de Retraso</h3>

                <p v-if="datos.motivosRetraso.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <ul v-else class="op-retrasos">
                  <li v-for="m in datos.motivosRetraso" :key="m.motivo" class="op-retrasos__item">
                    <div class="op-retrasos__fila">
                      <span>{{ m.motivo }}</span>
                      <strong>{{ formatearEntero(m.minutosAcumulados) }} min · {{ m.cantidadEventos }} eventos</strong>
                    </div>
                    <div class="op-retrasos__barra">
                      <div
                        class="op-retrasos__relleno"
                        :style="{ width: `${(m.minutosAcumulados / maxMinutosRetraso) * 100}%` }"
                      />
                    </div>
                  </li>
                </ul>

                <div class="op-eventos">
                  <strong>Eventos de Cambio de Estado</strong>
                  <p v-if="datos.eventosCambioEstado.cambiosManuales === 0 && datos.eventosCambioEstado.cambiosSistema === 0">
                    Sin registros para el período seleccionado
                  </p>
                  <p v-else>
                    {{ formatearEntero(datos.eventosCambioEstado.cambiosManuales) }} Cambios manuales,
                    {{ formatearEntero(datos.eventosCambioEstado.cambiosSistema) }} Cambios del sistema
                  </p>
                </div>
              </section>
            </div>
          </template>

          <div v-else class="reporte-estado">
            Sin datos operacionales para mostrar.
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
