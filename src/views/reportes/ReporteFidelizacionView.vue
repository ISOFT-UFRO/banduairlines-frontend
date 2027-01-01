<script setup lang="ts">
import { computed, inject, onMounted, ref, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import { calcularRangoPeriodo } from '../../services/reportes/reporteOperacionalService'
import { obtenerReporteFidelizacion } from '../../services/reportes/reporteFidelizacionService'
import {
  calcularEtiquetasEjeX,
  calcularSegmentosDonut,
  construirSparkline,
  formatearClp,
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
import type {
  NivelSocioFiltro,
  ReporteFidelizacionResponse,
} from '../../types/reportes/reporteFidelizacion'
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
const nivelSocio = ref<NivelSocioFiltro>(props.filtrosIniciales?.nivelSocio ?? '')
const promocionId = ref<number | ''>(props.filtrosIniciales?.promocionId ?? '')

const datos = ref<ReporteFidelizacionResponse | null>(null)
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
  chips.push(`Nivel: ${nivelSocio.value ? etiquetaNivel(nivelSocio.value) : 'Todos'}`)
  if (typeof promocionId.value === 'number') {
    chips.push(`Promoción: ${props.filtrosIniciales?.promocionEtiqueta ?? `#${promocionId.value}`}`)
  } else {
    chips.push('Promoción: Todas')
  }
  return chips
})

const ANCHO_SVG = 640
const ETIQUETA_NIVEL: Record<string, string> = {
  BASICO: 'Básico',
  PLATA: 'Plata',
  ORO: 'Oro',
  PLATINO: 'Platino',
}

const ALTO_SVG = 190
const PAD_IZQ = 48
const PAD_DER = 20
const PAD_SUP = 18
const PAD_INF = 18

const ETIQUETA_MOVIMIENTO: Record<string, string> = {
  ACUMULACION: 'Acumulación por Vuelo',
  CANJE: 'Canje de Millas',
  AJUSTE: 'Ajustes de Programa',
  EXPIRACION: 'Expiración de Millas',
}

function formatearCompacto(valor: number): string {
  if (valor >= 1_000_000) return `${(valor / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (valor >= 1_000) return `${Math.round(valor / 1_000)}K`
  return `${Math.round(valor)}`
}

function etiquetaNivel(nivel: string): string {
  return ETIQUETA_NIVEL[nivel.toUpperCase()] ?? nivel
}

function etiquetaMovimiento(nombre: string, tipo?: string): string {
  if (nombre.trim()) return nombre
  if (tipo && ETIQUETA_MOVIMIENTO[tipo.toUpperCase()]) return ETIQUETA_MOVIMIENTO[tipo.toUpperCase()]
  return tipo ?? 'Movimiento'
}

function formatearValorDescuento(tipo: string, valor: number): string {
  if (tipo.toUpperCase() === 'PORCENTAJE') return `${valor}%`
  return formatearClp(valor)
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
    const respuesta = await obtenerReporteFidelizacion(
      {
        desde,
        hasta,
        ...(nivelSocio.value ? { nivelSocio: nivelSocio.value } : {}),
        ...(typeof promocionId.value === 'number' ? { promocionId: promocionId.value } : {}),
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
      error.value = e instanceof Error ? e.message : 'No se pudo consultar el reporte de marketing y fidelización.'
    }
  } finally {
    if (id === solicitud) cargando.value = false
  }
}

function manejarVolver() {
  emit('volver')
  if (route?.name === 'reportes-fidelizacion' && router) {
    void router.push({ name: 'reportes' })
  }
}

function exportarPdf() {
  if (!datos.value) return
  imprimirReportePdf()
}

// --- Balance de Millas (Acumulación vs Canjes) ---
const serieAgrupada = computed(() =>
  agruparSerieTemporal(
    datos.value?.evolucionDiaria ?? [],
    rangoEfectivo.value.desde,
    rangoEfectivo.value.hasta,
    (clave, etiqueta) => ({
      fecha: clave,
      fechaEtiqueta: etiqueta,
      millasAcumuladas: 0,
      millasCanjeadas: 0,
      nuevosSocios: 0,
      usosCupones: 0,
    }),
    (dest, item) => {
      dest.millasAcumuladas += item.millasAcumuladas
      dest.millasCanjeadas += item.millasCanjeadas
      dest.nuevosSocios += item.nuevosSocios ?? 0
      dest.usosCupones += item.usosCupones ?? 0
    },
  ),
)

const maxMillasGrafico = computed(() => {
  const max = Math.max(
    0,
    ...serieAgrupada.value.items.flatMap((d) => [d.millasAcumuladas, d.millasCanjeadas]),
  )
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
    const yAcum = PAD_SUP + (1 - Math.max(0, item.millasAcumuladas) / maxMillasGrafico.value) * altoUtil
    const yCanj = PAD_SUP + (1 - Math.max(0, item.millasCanjeadas) / maxMillasGrafico.value) * altoUtil
    return {
      ...item,
      cx,
      yAcum,
      yCanj,
    }
  })
})

const trazoAcumuladas = computed(() =>
  trazoSuave(puntosGrafico.value.map((p) => ({ x: p.cx, y: p.yAcum }))),
)

const trazoCanjeadas = computed(() =>
  trazoSuave(puntosGrafico.value.map((p) => ({ x: p.cx, y: p.yCanj }))),
)

const areaAcumuladas = computed(() => {
  const pts = puntosGrafico.value
  if (!pts.length) return ''
  const base = ALTO_SVG - PAD_INF
  return `${trazoAcumuladas.value} L ${pts[pts.length - 1].cx.toFixed(1)} ${base} L ${pts[0].cx.toFixed(1)} ${base} Z`
})

const areaCanjeadas = computed(() => {
  const pts = puntosGrafico.value
  if (!pts.length) return ''
  const base = ALTO_SVG - PAD_INF
  return `${trazoCanjeadas.value} L ${pts[pts.length - 1].cx.toFixed(1)} ${base} L ${pts[0].cx.toFixed(1)} ${base} Z`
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

// --- Donut Socios por Nivel ---
const RADIO_DONUT = 54
const PALETA_NIVELES = [0, 1, 5, 3, 2, 4]

const nivelesNormalizados = computed(() =>
  (datos.value?.sociosPorNivel ?? []).map((item, idx) => ({
    ...item,
    etiqueta: etiquetaNivel(item.nivel),
    colorIdx: PALETA_NIVELES[idx % PALETA_NIVELES.length],
  })),
)

const segmentosDonut = computed(() => calcularSegmentosDonut(nivelesNormalizados.value, RADIO_DONUT))

const maxMillasMovimiento = computed(() => {
  const lista = datos.value?.movimientosMillasPorTipo ?? []
  return Math.max(1, ...lista.map((m) => m.millas))
})

const miniBarrasMillas = computed(() => {
  const serie = serieAgrupada.value.items.slice(-7)
  if (!serie.length) return []
  const max = Math.max(1, ...serie.map((d) => d.millasAcumuladas))
  return serie.map((d) => ({
    clave: d.fecha,
    alto: Math.max(20, Math.round((d.millasAcumuladas / max) * 100)),
  }))
})

const deltaNuevosSocios = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.nuevosSocios, datos.value.kpis.deltaNuevosSociosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaSociosActivos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.sociosActivosTotales, datos.value.kpis.deltaSociosActivosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaMillasAcum = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.millasAcumuladas, datos.value.kpis.deltaMillasAcumuladasPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaMillasCanj = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.millasCanjeadas, datos.value.kpis.deltaMillasCanjeadasPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaCupones = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.cuponesPromocionalesUsados, datos.value.kpis.deltaCuponesUsadosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)

const puntosSparkSocios = computed(() => {
  const orig = datos.value?.evolucionDiaria ?? []
  if (!orig.some((d) => typeof d.nuevosSocios === 'number')) return ''
  return construirSparkline(serieAgrupada.value.items.map((d) => d.nuevosSocios))
})

const puntosSparkCanjes = computed(() =>
  construirSparkline(serieAgrupada.value.items.map((d) => d.millasCanjeadas)),
)

const puntosSparkCupones = computed(() => {
  const orig = datos.value?.evolucionDiaria ?? []
  if (!orig.some((d) => typeof d.usosCupones === 'number')) return ''
  return construirSparkline(serieAgrupada.value.items.map((d) => d.usosCupones))
})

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

        <div class="op-reporte" aria-label="Reporte de Marketing y Fidelización">
          <header class="op-cabecera">
            <h1 class="op-cabecera__titulo">Reporte de Marketing y Fidelización</h1>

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
            Consultando reporte de marketing y fidelización...
          </div>

          <template v-else-if="datos">
            <!-- Fila de 5 KPIs -->
            <section class="op-kpis" aria-label="Indicadores de fidelización y promociones">
              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Nuevos Socios Registrados</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.nuevosSocios) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaNuevosSocios.anterior" class="op-kpi__sub">
                      {{ deltaNuevosSocios.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaNuevosSocios.estado}`">
                      {{ deltaNuevosSocios.texto }}
                    </span>
                  </div>
                  <svg v-if="puntosSparkSocios" class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline :points="puntosSparkSocios" class="op-spark__azul" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Socios Activos Totales</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.sociosActivosTotales) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaSociosActivos.anterior" class="op-kpi__sub">
                      {{ deltaSociosActivos.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaSociosActivos.estado}`">
                      {{ deltaSociosActivos.texto }}
                    </span>
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Millas Acumuladas</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.millasAcumuladas) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaMillasAcum.anterior" class="op-kpi__sub">
                      {{ deltaMillasAcum.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaMillasAcum.estado}`">
                      {{ deltaMillasAcum.texto }}
                    </span>
                  </div>
                  <div v-if="miniBarrasMillas.length" class="cm-minibarras" aria-hidden="true">
                    <span
                      v-for="bar in miniBarrasMillas"
                      :key="bar.clave"
                      class="cm-minibarras__barra"
                      :style="{ height: `${bar.alto}%` }"
                    />
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Millas Canjeadas</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.millasCanjeadas) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaMillasCanj.anterior" class="op-kpi__sub">
                      {{ deltaMillasCanj.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaMillasCanj.estado}`">
                      {{ deltaMillasCanj.texto }}
                    </span>
                  </div>
                  <svg v-if="puntosSparkCanjes" class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline :points="puntosSparkCanjes" class="op-spark__verde" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Cupones Promocionales Usados</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.cuponesPromocionalesUsados) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaCupones.anterior" class="op-kpi__sub">
                      {{ deltaCupones.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaCupones.estado}`">
                      {{ deltaCupones.texto }}
                    </span>
                  </div>
                  <svg v-if="puntosSparkCupones" class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline :points="puntosSparkCupones" class="op-spark__azul" />
                  </svg>
                </div>
              </article>
            </section>

            <!-- Fila media: Balance de Millas + Socios por Nivel -->
            <div class="op-grid-medio">
              <section class="op-card" aria-labelledby="titulo-balance-millas">
                <div class="op-card__cabecera">
                  <h2 id="titulo-balance-millas" class="op-card__titulo">
                    Balance {{ textoGranularidad(serieAgrupada.granularidad, 'ms') }} de Millas: Acumulación y Canjes · {{
                      etiquetaRangoGrafico(rangoEfectivo.desde, rangoEfectivo.hasta)
                    }}
                  </h2>

                  <div class="resumen-card__leyenda">
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--otp" />
                      Millas Acumuladas
                    </span>
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--retraso" />
                      Millas Canjeadas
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
                      aria-label="Balance diario entre millas acumuladas y millas canjeadas"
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
                          {{ formatearCompacto((pct / 100) * maxMillasGrafico) }}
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

                      <path v-if="areaAcumuladas" :d="areaAcumuladas" class="cm-area-ingresos" />
                      <path v-if="areaCanjeadas" :d="areaCanjeadas" class="cm-area-boletos" />

                      <path :d="trazoAcumuladas" class="cm-linea-ingresos" />
                      <path :d="trazoCanjeadas" class="cm-linea-boletos" />

                      <circle
                        v-if="puntoActivo"
                        :cx="puntoActivo.cx"
                        :cy="puntoActivo.yAcum"
                        r="3.5"
                        class="op-punto-otp op-punto-otp--activo"
                      />
                    </svg>

                    <div
                      v-if="puntoActivo"
                      class="grafico__tooltip op-tooltip"
                      :style="{
                        left: `${(puntoActivo.cx / ANCHO_SVG) * 100}%`,
                        top: `${(puntoActivo.yAcum / ALTO_SVG) * 100}%`,
                      }"
                    >
                      <strong>
                        {{ puntoActivo.fechaEtiqueta }} · +{{ formatearEntero(puntoActivo.millasAcumuladas) }} Millas Acumuladas | -{{ formatearEntero(puntoActivo.millasCanjeadas) }} Canjeadas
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

              <section class="op-card" aria-labelledby="titulo-socios-nivel">
                <h2 id="titulo-socios-nivel" class="op-card__titulo op-card__titulo--espacio">
                  Socios por Nivel de Fidelización
                </h2>

                <p v-if="nivelesNormalizados.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="op-donut-wrap">
                  <svg class="op-donut" viewBox="0 0 140 140" role="img" aria-label="Distribución de socios por nivel">
                    <g transform="rotate(-90 70 70)">
                      <circle
                        v-for="seg in segmentosDonut"
                        :key="seg.nivel"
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
                    <li v-for="item in nivelesNormalizados" :key="item.nivel" class="op-donut-item">
                      <span class="leyenda-punto" :class="`cm-dot--${item.colorIdx}`" />
                      <span>
                        {{ item.etiqueta }}: {{ item.porcentaje.toFixed(1).replace(/\.0$/, '') }}% · {{ formatearEntero(item.cantidadSocios) }} socios
                      </span>
                    </li>
                  </ul>
                </div>
              </section>
            </div>

            <!-- Fila inferior: Efectividad de Promociones + Movimientos de Millas -->
            <div class="op-grid-inferior">
              <section class="op-card" aria-labelledby="titulo-promociones">
                <h2 id="titulo-promociones" class="op-card__titulo op-card__titulo--espacio">
                  Efectividad de Promociones y Cupones
                </h2>

                <p v-if="datos.efectividadPromociones.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="tabla-rutas__contenedor">
                  <table class="tabla-rutas op-tabla-rutas">
                    <thead>
                      <tr class="tabla-rutas__encabezado">
                        <th scope="col" class="tabla-rutas__th">Código Promo</th>
                        <th scope="col" class="tabla-rutas__th">Tipo Descuento</th>
                        <th scope="col" class="tabla-rutas__th">Valor</th>
                        <th scope="col" class="tabla-rutas__th">Usos Actuales</th>
                        <th scope="col" class="tabla-rutas__th">Usos Máximos</th>
                        <th scope="col" class="tabla-rutas__th">Total Descontado</th>
                        <th scope="col" class="tabla-rutas__th">Ingreso Generado</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="promo in datos.efectividadPromociones" :key="promo.codigo" class="tabla-rutas__fila">
                        <td class="tabla-rutas__td op-celda-fuerte">{{ promo.codigo }}</td>
                        <td class="tabla-rutas__td">{{ promo.tipoDescuento }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearValorDescuento(promo.tipoDescuento, promo.valor) }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearEntero(promo.usosActuales) }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">
                          {{ promo.usosMaximos === null ? 'Sin límite' : formatearEntero(promo.usosMaximos) }}
                        </td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearClp(promo.totalDescontadoClp) }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num op-celda-fuerte">{{ formatearClp(promo.ingresoGeneradoClp) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section class="op-card" aria-labelledby="titulo-movimientos-millas">
                <h2 id="titulo-movimientos-millas" class="op-card__titulo op-card__titulo--espacio">
                  Movimientos de Millas por Tipo y Beneficios
                </h2>

                <h3 class="op-subtitulo">Distribución de Movimientos de Millas</h3>

                <p v-if="datos.movimientosMillasPorTipo.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <ul v-else class="op-retrasos">
                  <li v-for="(mov, idx) in datos.movimientosMillasPorTipo" :key="`${mov.nombre}-${idx}`" class="op-retrasos__item">
                    <div class="op-retrasos__fila">
                      <span>{{ etiquetaMovimiento(mov.nombre, mov.tipo) }}</span>
                      <strong>{{ formatearEntero(mov.millas) }} millas</strong>
                    </div>
                    <div class="op-retrasos__barra">
                      <div
                        class="op-retrasos__relleno cm-extras-barra"
                        :style="{ width: `${(mov.millas / maxMillasMovimiento) * 100}%` }"
                      />
                    </div>
                  </li>
                </ul>

                <div class="op-eventos">
                  <strong>Beneficios del Programa</strong>
                  <p v-if="datos.beneficiosPrograma.vuelosPagadosConMillas === 0 && datos.beneficiosPrograma.porcentajeBoletosConSocio === 0">
                    Sin registros para el período seleccionado
                  </p>
                  <p v-else>
                    {{ formatearEntero(datos.beneficiosPrograma.vuelosPagadosConMillas) }} vuelos pagados con millas acumuladas.
                    {{ datos.beneficiosPrograma.porcentajeBoletosConSocio.toFixed(1) }}% de boletos emitidos incluyen número de socio.
                  </p>
                </div>
              </section>
            </div>
          </template>

          <div v-else class="reporte-estado">
            Sin datos de fidelización para mostrar.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
