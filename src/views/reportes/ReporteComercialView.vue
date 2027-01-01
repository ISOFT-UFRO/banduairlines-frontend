<script setup lang="ts">
import { computed, inject, onMounted, ref, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import { calcularRangoPeriodo } from '../../services/reportes/reporteOperacionalService'
import { obtenerReporteComercial } from '../../services/reportes/reporteComercialService'
import {
  calcularEtiquetasEjeX,
  calcularSegmentosDonut,
  construirSparkline,
  formatearClp,
  formatearClpCompacto,
  formatearDelta,
  formatearEntero,
  trazoSuave,
  usarTokenAdministrador,
  type EstadoDelta,
} from '../../utils/reportes/comun'
import {
  agruparSerieTemporal,
  detectarPeriodoInicial,
  etiquetaPeriodoAplicado,
  etiquetaRangoGrafico,
  imprimirReportePdf,
  textoGranularidad,
  type FiltroAplicadoReporte,
} from '../../utils/reportes/fechas'
import type { PeriodoOperacional } from '../../types/reportes/reporteOperacional'
import type { ReporteComercialResponse } from '../../types/reportes/reporteComercial'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string; filtrosIniciales?: FiltroAplicadoReporte; autoPdf?: boolean }>()
const emit = defineEmits<{
  volver: []
  'editar-filtros': []
  'pdf-generado': []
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
const packTarifarioId = ref<number | ''>(props.filtrosIniciales?.packTarifarioId ?? '')

const datos = ref<ReporteComercialResponse | null>(null)
const cargando = ref(false)
const error = ref('')
const indiceHover = ref<number | null>(null)
const lienzoGrafico = ref<HTMLElement | null>(null)

let solicitud = 0

const tokenEfectivo = usarTokenAdministrador(() => props.token)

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
  if (typeof packTarifarioId.value === 'number') {
    chips.push(`Pack: ${props.filtrosIniciales?.packEtiqueta ?? `#${packTarifarioId.value}`}`)
  } else {
    chips.push('Pack: Todos')
  }
  return chips
})

const ANCHO_SVG = 640
const ALTO_SVG = 190
const PAD_IZQ = 48
const PAD_DER = 42
const PAD_SUP = 18
const PAD_INF = 18

const ETIQUETA_EXTRA: Record<string, string> = {
  ASIENTO_PREFERENTE: 'Selección de Asiento',
  EQUIPAJE_CABINA: 'Equipaje de Cabina',
  EQUIPAJE_BODEGA: 'Equipaje en Bodega',
  EMBARQUE_PRIORITARIO: 'Embarque Prioritario',
}

function etiquetaExtra(nombre: string, tipo?: string): string {
  if (nombre.trim()) return nombre
  if (tipo && ETIQUETA_EXTRA[tipo]) return ETIQUETA_EXTRA[tipo]
  return tipo ?? 'Servicio adicional'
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
    const respuesta = await obtenerReporteComercial(
      {
        desde,
        hasta,
        ...(typeof rutaId.value === 'number' ? { rutaId: rutaId.value } : {}),
        ...(typeof packTarifarioId.value === 'number' ? { packTarifarioId: packTarifarioId.value } : {}),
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
      error.value = e instanceof Error ? e.message : 'No se pudo consultar el reporte comercial.'
    }
  } finally {
    if (id === solicitud) cargando.value = false
  }
}

function manejarVolver() {
  emit('volver')
  if (route?.name === 'reportes-comercial' && router) {
    void router.push({ name: 'reportes' })
  }
}

function exportarPdf() {
  if (!datos.value) return
  imprimirReportePdf()
}

// --- Geometría del gráfico de evolución (Ingresos CLP + Boletos Vendidos) ---
const serieAgrupada = computed(() =>
  agruparSerieTemporal(
    datos.value?.evolucionDiaria ?? [],
    rangoEfectivo.value.desde,
    rangoEfectivo.value.hasta,
    (clave, etiqueta) => ({
      fecha: clave,
      fechaEtiqueta: etiqueta,
      ingresosClp: 0,
      boletosVendidos: 0,
    }),
    (dest, item) => {
      dest.ingresosClp += item.ingresosClp
      dest.boletosVendidos += item.boletosVendidos
    },
  ),
)

const maxIngresosGrafico = computed(() => {
  const max = Math.max(0, ...serieAgrupada.value.items.map((d) => d.ingresosClp))
  return max > 0 ? max * 1.12 : 1
})

const maxBoletosGrafico = computed(() => {
  const max = Math.max(0, ...serieAgrupada.value.items.map((d) => d.boletosVendidos))
  return max > 0 ? max * 1.12 : 1
})

const puntosGrafico = computed(() => {
  const serie = serieAgrupada.value.items
  const n = serie.length
  if (!n) return []

  const anchoUtil = ANCHO_SVG - PAD_IZQ - PAD_DER
  const altoUtil = ALTO_SVG - PAD_SUP - PAD_INF

  return serie.map((item, i) => {
    const cx = n === 1
      ? PAD_IZQ + anchoUtil / 2
      : PAD_IZQ + (i / (n - 1)) * anchoUtil
    const yIngresos = PAD_SUP + (1 - Math.max(0, item.ingresosClp) / maxIngresosGrafico.value) * altoUtil
    const yBoletos = PAD_SUP + (1 - Math.max(0, item.boletosVendidos) / maxBoletosGrafico.value) * altoUtil
    return {
      ...item,
      cx,
      yIngresos,
      yBoletos,
    }
  })
})

const trazoIngresos = computed(() =>
  trazoSuave(puntosGrafico.value.map((p) => ({ x: p.cx, y: p.yIngresos }))),
)

const trazoBoletos = computed(() =>
  trazoSuave(puntosGrafico.value.map((p) => ({ x: p.cx, y: p.yBoletos }))),
)

const areaIngresos = computed(() => {
  const pts = puntosGrafico.value
  if (!pts.length) return ''
  const base = ALTO_SVG - PAD_INF
  return `${trazoIngresos.value} L ${pts[pts.length - 1].cx.toFixed(1)} ${base} L ${pts[0].cx.toFixed(1)} ${base} Z`
})

const areaBoletos = computed(() => {
  const pts = puntosGrafico.value
  if (!pts.length) return ''
  const base = ALTO_SVG - PAD_INF
  return `${trazoBoletos.value} L ${pts[pts.length - 1].cx.toFixed(1)} ${base} L ${pts[0].cx.toFixed(1)} ${base} Z`
})

const indiceDefecto = computed(() => {
  const pts = puntosGrafico.value
  if (!pts.length) return -1
  return Math.max(0, Math.floor(pts.length * 0.65))
})

const indiceActivo = computed(() => indiceHover.value ?? indiceDefecto.value)
const puntoActivo = computed(() => (indiceActivo.value >= 0 ? puntosGrafico.value[indiceActivo.value] : undefined))

const etiquetasEjeX = computed(() => calcularEtiquetasEjeX(puntosGrafico.value, ANCHO_SVG))

function alMoverGrafico(evento: MouseEvent) {
  const el = lienzoGrafico.value
  const n = puntosGrafico.value.length
  if (!el || !n) return
  const rect = el.getBoundingClientRect()
  const xSvg = ((evento.clientX - rect.left) / rect.width) * ANCHO_SVG
  const anchoUtil = ANCHO_SVG - PAD_IZQ - PAD_DER
  const idx = Math.round(((xSvg - PAD_IZQ) / anchoUtil) * Math.max(1, n - 1))
  indiceHover.value = Math.min(n - 1, Math.max(0, idx))
}

function alSalirGrafico() {
  indiceHover.value = null
}

// --- Donut de Ventas por Pack Tarifario & Cabina ---
const RADIO_DONUT = 54
const CANTIDAD_COLORES_DONUT = 6

const ventasDonutNormalizadas = computed(() =>
  (datos.value?.ventasPorPackYCabina ?? []).map((item, idx) => ({
    ...item,
    colorIdx: idx % CANTIDAD_COLORES_DONUT,
  })),
)

const segmentosDonut = computed(() => calcularSegmentosDonut(ventasDonutNormalizadas.value, RADIO_DONUT))

const maxIngresosExtra = computed(() => {
  const lista = datos.value?.ingresosPorExtras ?? []
  return Math.max(1, ...lista.map((m) => m.ingresosClp))
})

const miniBarrasExtras = computed(() => {
  const serie = (datos.value?.ingresosPorExtras ?? []).slice(0, 7)
  if (!serie.length) return []
  const max = Math.max(1, ...serie.map((e) => e.ingresosClp))
  return serie.map((e, i) => ({
    clave: `${e.nombre}-${i}`,
    alto: Math.max(20, Math.round((e.ingresosClp / max) * 100)),
  }))
})

const deltaIngresos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.ingresosTotalesClp, datos.value.kpis.deltaIngresosPct, 'clp')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaBoletos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.boletosVendidos, datos.value.kpis.deltaBoletosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaTicket = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.ticketPromedioClp, datos.value.kpis.deltaTicketPromedioPct, 'clp')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaExtras = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.ingresosExtrasClp, datos.value.kpis.deltaExtrasPct ?? null, 'clp')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaOcupacion = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.ocupacionComercialPct, datos.value.kpis.deltaOcupacionPct, 'porcentaje')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)

const puntosSparkIngresos = computed(() =>
  construirSparkline(serieAgrupada.value.items.map((d) => d.ingresosClp)),
)
const puntosSparkBoletos = computed(() =>
  construirSparkline(serieAgrupada.value.items.map((d) => d.boletosVendidos)),
)
const puntosSparkTicket = computed(() =>
  construirSparkline(
    serieAgrupada.value.items.map((d) =>
      d.boletosVendidos > 0 ? d.ingresosClp / d.boletosVendidos : 0,
    ),
  ),
)

watch(tokenEfectivo, () => {
  void consultar()
})

onMounted(() => {
  void consultar()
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

        <div v-if="error" class="alerta-reportes alerta-reportes--error" role="alert">
          <span>{{ error }}</span>
          <button type="button" class="alerta-reportes__reintentar" @click="consultar">
            Reintentar
          </button>
        </div>

        <div class="op-reporte" aria-label="Reporte Comercial y de Ventas">
          <header class="op-cabecera">
            <h1 class="op-cabecera__titulo">Reporte Comercial y de Ventas</h1>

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
            Consultando reporte comercial...
          </div>

          <template v-else-if="datos">
            <!-- Fila de 5 KPIs -->
            <section class="op-kpis" aria-label="Indicadores comerciales clave">
              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Ingresos Totales</span>
                <strong class="op-kpi__valor cm-kpi__valor">{{ formatearClp(datos.kpis.ingresosTotalesClp) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaIngresos.anterior" class="op-kpi__sub">
                      {{ deltaIngresos.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaIngresos.estado}`">
                      {{ deltaIngresos.texto }}
                    </span>
                  </div>
                  <svg class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline v-if="puntosSparkIngresos" :points="puntosSparkIngresos" class="op-spark__azul" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Boletos Vendidos</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.boletosVendidos) }}</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaBoletos.anterior" class="op-kpi__sub">
                      {{ deltaBoletos.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaBoletos.estado}`">
                      {{ deltaBoletos.texto }}
                    </span>
                  </div>
                  <svg class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline v-if="puntosSparkBoletos" :points="puntosSparkBoletos" class="op-spark__azul" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Ticket Promedio</span>
                <strong class="op-kpi__valor cm-kpi__valor">{{ formatearClp(datos.kpis.ticketPromedioClp) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaTicket.anterior" class="op-kpi__sub">
                      {{ deltaTicket.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaTicket.estado}`">
                      {{ deltaTicket.texto }}
                    </span>
                  </div>
                  <svg class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline v-if="puntosSparkTicket" :points="puntosSparkTicket" class="op-spark__verde" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Ingresos Extras</span>
                <strong class="op-kpi__valor cm-kpi__valor">{{ formatearClp(datos.kpis.ingresosExtrasClp) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaExtras.anterior" class="op-kpi__sub">
                      {{ deltaExtras.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaExtras.estado}`">
                      {{ deltaExtras.texto }}
                    </span>
                  </div>
                  <div v-if="miniBarrasExtras.length" class="cm-minibarras" aria-hidden="true">
                    <span
                      v-for="bar in miniBarrasExtras"
                      :key="bar.clave"
                      class="cm-minibarras__barra"
                      :style="{ height: `${bar.alto}%` }"
                    />
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Ocupación Comercial Promedio</span>
                <strong class="op-kpi__valor">{{ datos.kpis.ocupacionComercialPct.toFixed(1) }}%</strong>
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
                    <div
                      class="op-minibarra__relleno"
                      :style="{ width: `${Math.min(100, Math.max(0, datos.kpis.ocupacionComercialPct))}%` }"
                    />
                  </div>
                </div>
              </article>
            </section>

            <!-- Fila media: Gráfico evolución diaria + Donut Ventas por Pack & Cabina -->
            <div class="op-grid-medio">
              <section class="op-card" aria-labelledby="titulo-evolucion-comercial">
                <div class="op-card__cabecera">
                  <h2 id="titulo-evolucion-comercial" class="op-card__titulo">
                    Evolución de Ventas e Ingresos {{ textoGranularidad(serieAgrupada.granularidad, 'mp') }} · {{
                      etiquetaRangoGrafico(rangoEfectivo.desde, rangoEfectivo.hasta)
                    }}
                  </h2>

                  <div class="resumen-card__leyenda">
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--otp" />
                      Ingresos CLP
                    </span>
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--retraso" />
                      Boletos Vendidos
                    </span>
                  </div>
                </div>

                <p v-if="puntosGrafico.length === 0" class="op-estado-vacio">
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
                      aria-label="Evolución diaria de ingresos en CLP y boletos vendidos"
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
                          {{ formatearClpCompacto((pct / 100) * maxIngresosGrafico) }}
                        </text>
                        <text
                          :x="ANCHO_SVG - PAD_DER + 6"
                          :y="PAD_SUP + (1 - pct / 100) * (ALTO_SVG - PAD_SUP - PAD_INF) + 3"
                          class="op-ejey op-ejey--der"
                        >
                          {{ Math.round((pct / 100) * maxBoletosGrafico) }}
                        </text>
                      </g>

                      <line
                        v-if="puntoActivo"
                        :x1="puntoActivo.cx"
                        :x2="puntoActivo.cx"
                        :y1="PAD_SUP"
                        :y2="ALTO_SVG - PAD_INF"
                        class="op-gridline"
                      />

                      <path v-if="areaIngresos" :d="areaIngresos" class="cm-area-ingresos" />
                      <path v-if="areaBoletos" :d="areaBoletos" class="cm-area-boletos" />

                      <path :d="trazoIngresos" class="cm-linea-ingresos" />
                      <path :d="trazoBoletos" class="cm-linea-boletos" />

                      <circle
                        v-if="puntoActivo"
                        :cx="puntoActivo.cx"
                        :cy="puntoActivo.yIngresos"
                        r="4"
                        class="op-punto-otp op-punto-otp--activo"
                      />
                    </svg>

                    <div
                      v-if="puntoActivo"
                      class="grafico__tooltip op-tooltip"
                      :style="{
                        left: `${(puntoActivo.cx / ANCHO_SVG) * 100}%`,
                        top: `${(puntoActivo.yIngresos / ALTO_SVG) * 100}%`,
                      }"
                    >
                      <strong>
                        {{ puntoActivo.fechaEtiqueta }} · {{ formatearClpCompacto(puntoActivo.ingresosClp) }} CLP | {{ formatearEntero(puntoActivo.boletosVendidos) }} Boletos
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

              <section class="op-card" aria-labelledby="titulo-pack-cabina">
                <h2 id="titulo-pack-cabina" class="op-card__titulo op-card__titulo--espacio">
                  Ventas por Pack Tarifario &amp; Cabina
                </h2>

                <p v-if="ventasDonutNormalizadas.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="op-donut-wrap">
                  <svg class="op-donut" viewBox="0 0 140 140" role="img" aria-label="Distribución de ventas por pack tarifario y cabina">
                    <g transform="rotate(-90 70 70)">
                      <circle
                        v-for="seg in segmentosDonut"
                        :key="seg.etiqueta"
                        cx="70"
                        cy="70"
                        :r="RADIO_DONUT"
                        fill="none"
                        stroke-width="24"
                        :stroke-dasharray="seg.dasharray"
                        :stroke-dashoffset="seg.dashoffset"
                        :class="`cm-seg--${seg.colorIdx}`"
                      />
                    </g>
                  </svg>

                  <ul class="op-donut-lista">
                    <li v-for="item in ventasDonutNormalizadas" :key="item.etiqueta" class="op-donut-item">
                      <span class="leyenda-punto" :class="`cm-dot--${item.colorIdx}`" />
                      <span>
                        {{ item.etiqueta }}: {{ item.porcentaje.toFixed(1).replace(/\.0$/, '') }}% · {{ formatearEntero(item.cantidadBoletos) }} boletos
                      </span>
                    </li>
                  </ul>
                </div>
              </section>
            </div>

            <!-- Fila inferior: Rutas Comerciales más Rentables + Servicios Adicionales -->
            <div class="op-grid-inferior">
              <section class="op-card" aria-labelledby="titulo-rutas-rentables">
                <h2 id="titulo-rutas-rentables" class="op-card__titulo op-card__titulo--espacio">
                  Rutas Comerciales más Rentables
                </h2>

                <p v-if="datos.rutasRentables.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="tabla-rutas__contenedor">
                  <table class="tabla-rutas op-tabla-rutas">
                    <thead>
                      <tr class="tabla-rutas__encabezado">
                        <th scope="col" class="tabla-rutas__th">Ruta</th>
                        <th scope="col" class="tabla-rutas__th">Origen/Destino</th>
                        <th scope="col" class="tabla-rutas__th">Boletos Vendidos</th>
                        <th scope="col" class="tabla-rutas__th">Ocupación</th>
                        <th scope="col" class="tabla-rutas__th">Ingreso Tarifas</th>
                        <th scope="col" class="tabla-rutas__th">Ingreso Extras</th>
                        <th scope="col" class="tabla-rutas__th">Total Recaudado</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="item in datos.rutasRentables" :key="item.rutaId" class="tabla-rutas__fila">
                        <td class="tabla-rutas__td op-celda-fuerte">{{ item.rutaIata }}</td>
                        <td class="tabla-rutas__td">{{ item.origenDestino }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearEntero(item.boletosVendidos) }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ item.ocupacionPct.toFixed(1) }}%</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearClp(item.ingresoTarifasClp) }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearClp(item.ingresoExtrasClp) }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num op-celda-fuerte">{{ formatearClp(item.totalRecaudadoClp) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section class="op-card" aria-labelledby="titulo-ingresos-extras">
                <h2 id="titulo-ingresos-extras" class="op-card__titulo op-card__titulo--espacio">
                  Ingresos por Servicios Adicionales
                </h2>

                <h3 class="op-subtitulo">Desglose de Ventas por Tipo de Extra</h3>

                <p v-if="datos.ingresosPorExtras.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <ul v-else class="op-retrasos">
                  <li v-for="(extra, idx) in datos.ingresosPorExtras" :key="`${extra.nombre}-${idx}`" class="op-retrasos__item">
                    <div class="op-retrasos__fila">
                      <span>{{ etiquetaExtra(extra.nombre, extra.tipo) }}</span>
                      <strong>{{ formatearClp(extra.ingresosClp) }}</strong>
                    </div>
                    <div class="op-retrasos__barra">
                      <div
                        class="op-retrasos__relleno cm-extras-barra"
                        :style="{ width: `${(extra.ingresosClp / maxIngresosExtra) * 100}%` }"
                      />
                    </div>
                  </li>
                </ul>

                <div class="op-eventos">
                  <strong>Resumen de Compras con Extras</strong>
                  <p v-if="datos.resumenComprasExtras.porcentajePasajerosConExtras === 0 && datos.resumenComprasExtras.promedioExtrasPorBoletoClp === 0">
                    Sin registros para el período seleccionado
                  </p>
                  <p v-else>
                    {{ datos.resumenComprasExtras.porcentajePasajerosConExtras.toFixed(1) }}% de los pasajeros compraron al menos 1 extra.
                    Promedio de {{ formatearClp(datos.resumenComprasExtras.promedioExtrasPorBoletoClp) }} CLP en extras por boleto.
                  </p>
                </div>
              </section>
            </div>
          </template>

          <div v-else class="reporte-estado">
            Sin datos comerciales para mostrar.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
