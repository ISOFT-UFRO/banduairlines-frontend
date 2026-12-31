<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import {
  calcularRangoPeriodo,
  obtenerRutasActivas,
} from '../../services/reportes/reporteOperacionalService'
import {
  obtenerPacksActivos,
  obtenerReporteComercial,
} from '../../services/reportes/reporteComercialService'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'
import { fechaLocal } from '../../utils/reportes/fechas'
import type { PeriodoOperacional, RutaCatalogoApi } from '../../types/reportes/reporteOperacional'
import type {
  PackTarifarioCatalogoApi,
  ReporteComercialResponse,
} from '../../types/reportes/reporteComercial'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string }>()
const emit = defineEmits<{
  volver: []
  'request-login': []
}>()

const route = inject(routeLocationKey, null)
const router = inject(routerKey, null)

const periodo = ref<PeriodoOperacional>('30d')
const rutaId = ref<number | ''>('')
const packTarifarioId = ref<number | ''>('')

const rutas = ref<RutaCatalogoApi[]>([])
const packs = ref<PackTarifarioCatalogoApi[]>([])
const datos = ref<ReporteComercialResponse | null>(null)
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

const opcionesPeriodo = computed(() => [
  { valor: '30d' as const, etiqueta: `Últimos 30 días (${formatearRangoCorto('30d')})` },
  { valor: '14d' as const, etiqueta: `Últimos 14 días (${formatearRangoCorto('14d')})` },
  { valor: '7d' as const, etiqueta: `Últimos 7 días (${formatearRangoCorto('7d')})` },
])

const ANCHO_SVG = 640
const ALTO_SVG = 190
const PAD_IZQ = 48
const PAD_DER = 42
const PAD_SUP = 18
const PAD_INF = 18

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const ETIQUETA_EXTRA: Record<string, string> = {
  ASIENTO_PREFERENTE: 'Selección de Asiento',
  EQUIPAJE_CABINA: 'Equipaje de Cabina',
  EQUIPAJE_BODEGA: 'Equipaje en Bodega',
  EMBARQUE_PRIORITARIO: 'Embarque Prioritario',
}

function formatearFechaCorta(iso: string): string {
  const partes = iso.split('-')
  if (partes.length !== 3) return iso
  const mesIdx = Number(partes[1]) - 1
  return `${partes[2]} ${MESES_CORTOS[mesIdx] ?? partes[1]}`
}

function formatearRangoCorto(p: PeriodoOperacional): string {
  const r = calcularRangoPeriodo(p)
  return `${formatearFechaCorta(r.desde)} - ${formatearFechaCorta(r.hasta)}`
}

function formatearEntero(valor: number): string {
  return new Intl.NumberFormat('es-CL').format(Math.round(valor))
}

function formatearClp(valor: number): string {
  return `$${formatearEntero(valor)}`
}

function formatearClpCompacto(valor: number): string {
  if (valor >= 1_000_000_000) return `$${(valor / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`
  if (valor >= 1_000_000) return `$${(valor / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (valor >= 1_000) return `$${Math.round(valor / 1_000)}K`
  return `$${Math.round(valor)}`
}

function etiquetaExtra(nombre: string, tipo?: string): string {
  if (nombre.trim()) return nombre
  if (tipo && ETIQUETA_EXTRA[tipo]) return ETIQUETA_EXTRA[tipo]
  return tipo ?? 'Servicio adicional'
}

type EstadoDelta = 'exito' | 'negativo' | 'neutro'

function formatearDelta(
  actual: number,
  valor: number | null,
  modo: 'porcentaje' | 'entero' | 'clp',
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
  const diferencia = Math.round(actual) - anterior
  const estado: EstadoDelta = diferencia === 0 ? 'neutro' : diferencia > 0 ? 'exito' : 'negativo'
  const signo = diferencia > 0 ? '+' : diferencia < 0 ? '-' : ''

  if (modo === 'clp') {
    return {
      anterior: `$${formatearEntero(anterior)}`,
      texto: `${signo}$${formatearEntero(Math.abs(diferencia))}`,
      estado,
    }
  }

  return {
    anterior: formatearEntero(anterior),
    texto: `${diferencia > 0 ? '+' : ''}${formatearEntero(diferencia)}`,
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

function trazoSuave(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return ''
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] ?? coords[i]
    const p1 = coords[i]
    const p2 = coords[i + 1]
    const p3 = coords[i + 2] ?? p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

async function sincronizarTokenCompartido() {
  tokenCompartido.value = await obtenerCredencial().catch(() => undefined)
}

async function cargarCatalogos() {
  const [resRutas, resPacks] = await Promise.allSettled([
    obtenerRutasActivas(tokenEfectivo.value),
    obtenerPacksActivos(tokenEfectivo.value),
  ])
  rutas.value = resRutas.status === 'fulfilled' ? resRutas.value : []
  packs.value = resPacks.status === 'fulfilled' ? resPacks.value : []
}

async function consultar() {
  const id = ++solicitud
  error.value = ''
  cargando.value = true
  indiceHover.value = null

  const { desde, hasta } = calcularRangoPeriodo(periodo.value)
  try {
    const respuesta = await obtenerReporteComercial(
      {
        periodo: periodo.value,
        desde,
        hasta,
        ...(typeof rutaId.value === 'number' ? { rutaId: rutaId.value } : {}),
        ...(typeof packTarifarioId.value === 'number' ? { packTarifarioId: packTarifarioId.value } : {}),
      },
      tokenEfectivo.value,
    )
    if (id === solicitud) datos.value = respuesta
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

function exportarCsv() {
  if (!datos.value) return
  const filas = [
    ['Ruta', 'Origen/Destino', 'Boletos Vendidos', 'Ocupacion %', 'Ingreso Tarifas CLP', 'Ingreso Extras CLP', 'Total Recaudado CLP'],
    ...datos.value.rutasRentables.map((r) => [
      r.rutaIata,
      r.origenDestino,
      String(r.boletosVendidos),
      `${r.ocupacionPct}`,
      String(r.ingresoTarifasClp),
      String(r.ingresoExtrasClp),
      String(r.totalRecaudadoClp),
    ]),
  ]
  const csv = filas.map((f) => f.map((c) => `"${c}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `reporte-comercial-${datos.value.desde}-${datos.value.hasta}.csv`
  enlace.click()
  URL.revokeObjectURL(url)
  aviso.value = `Reporte Comercial (${datos.value.desde} al ${datos.value.hasta}) exportado en formato CSV.`
}

// --- Geometría del gráfico de evolución diaria (Ingresos CLP + Boletos Vendidos) ---
const maxIngresosGrafico = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  const max = Math.max(0, ...serie.map((d) => d.ingresosClp))
  return max > 0 ? max * 1.12 : 1
})

const maxBoletosGrafico = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  const max = Math.max(0, ...serie.map((d) => d.boletosVendidos))
  return max > 0 ? max * 1.12 : 1
})

const puntosGrafico = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  const n = serie.length
  if (!n) return []

  const anchoUtil = ANCHO_SVG - PAD_IZQ - PAD_DER
  const altoUtil = ALTO_SVG - PAD_SUP - PAD_INF
  const hoyIso = fechaLocal(new Date())

  return serie.map((item, i) => {
    const cx = n === 1
      ? PAD_IZQ + anchoUtil / 2
      : PAD_IZQ + (i / (n - 1)) * anchoUtil
    const yIngresos = PAD_SUP + (1 - Math.max(0, item.ingresosClp) / maxIngresosGrafico.value) * altoUtil
    const yBoletos = PAD_SUP + (1 - Math.max(0, item.boletosVendidos) / maxBoletosGrafico.value) * altoUtil
    return {
      ...item,
      fechaEtiqueta: item.fecha === hoyIso ? 'Hoy' : formatearFechaCorta(item.fecha),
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

const etiquetasEjeX = computed(() => {
  const pts = puntosGrafico.value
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
const CIRCUNFERENCIA = 2 * Math.PI * RADIO_DONUT
const CANTIDAD_COLORES_DONUT = 6

const ventasDonutNormalizadas = computed(() =>
  (datos.value?.ventasPorPackYCabina ?? []).map((item, idx) => ({
    ...item,
    colorIdx: idx % CANTIDAD_COLORES_DONUT,
  })),
)

const segmentosDonut = computed(() => {
  const activos = ventasDonutNormalizadas.value.filter((e) => e.porcentaje > 0)
  const total = activos.reduce((acc, e) => acc + e.porcentaje, 0) || 100
  let acumulado = 0
  return activos.map((item) => {
    const fraccion = item.porcentaje / total
    const longitud = Math.max(0, fraccion * CIRCUNFERENCIA - 2)
    const offset = -acumulado * CIRCUNFERENCIA
    acumulado += fraccion
    return {
      ...item,
      dasharray: `${longitud.toFixed(2)} ${CIRCUNFERENCIA.toFixed(2)}`,
      dashoffset: offset.toFixed(2),
    }
  })
})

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
  construirSparkline((datos.value?.evolucionDiaria ?? []).map((d) => d.ingresosClp)),
)
const puntosSparkBoletos = computed(() =>
  construirSparkline((datos.value?.evolucionDiaria ?? []).map((d) => d.boletosVendidos)),
)
const puntosSparkTicket = computed(() =>
  construirSparkline(
    (datos.value?.evolucionDiaria ?? []).map((d) =>
      d.boletosVendidos > 0 ? d.ingresosClp / d.boletosVendidos : 0,
    ),
  ),
)

watch([periodo, rutaId, packTarifarioId], () => {
  void consultar()
})

watch(tokenEfectivo, () => {
  void cargarCatalogos()
  void consultar()
})

onMounted(async () => {
  await sincronizarTokenCompartido()
  window.addEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
  void cargarCatalogos()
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

        <section class="reporte-tarjeta op-reporte" aria-label="Reporte Comercial y de Ventas">
          <header class="op-cabecera">
            <h1 class="op-cabecera__titulo">Reporte Comercial y de Ventas</h1>

            <div class="op-controles">
              <label class="op-control">
                <span class="sr-only">Período</span>
                <select v-model="periodo" :disabled="cargando" aria-label="Período del reporte">
                  <option v-for="op in opcionesPeriodo" :key="op.valor" :value="op.valor">
                    {{ op.etiqueta }}
                  </option>
                </select>
              </label>

              <label class="op-control">
                <span class="sr-only">Ruta</span>
                <select v-model="rutaId" :disabled="cargando" aria-label="Filtrar por ruta">
                  <option value="">Ruta: Todas las rutas</option>
                  <option v-for="r in rutas" :key="r.id" :value="r.id">
                    Ruta: {{ r.origenCodigoIata }} → {{ r.destinoCodigoIata }} ({{ r.origenCiudad }} → {{ r.destinoCiudad }})
                  </option>
                </select>
              </label>

              <label class="op-control">
                <span class="sr-only">Pack tarifario</span>
                <select v-model="packTarifarioId" :disabled="cargando" aria-label="Filtrar por pack tarifario">
                  <option value="">Pack Tarifario: Todos</option>
                  <option v-for="p in packs" :key="p.id" :value="p.id">
                    Pack Tarifario: {{ p.nombre }}
                  </option>
                </select>
              </label>

              <button type="button" class="btn-primario op-btn-exportar" :disabled="!datos" @click="exportarCsv">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M4 15.5h12" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span>Exportar Reporte</span>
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
                <span class="op-kpi__etiqueta">Ingresos Totales (CLP)</span>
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
                <span class="op-kpi__etiqueta">Ticket Promedio (CLP)</span>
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
                <span class="op-kpi__etiqueta">Ingresos Extras (CLP)</span>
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
                    Evolución de Ventas e Ingresos Diarios ({{
                      periodo === '30d' ? 'Últimos 30 días' : periodo === '14d' ? 'Últimos 14 días' : 'Últimos 7 días'
                    }})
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
                        {{ formatearClpCompacto(puntoActivo.ingresosClp) }} CLP | {{ formatearEntero(puntoActivo.boletosVendidos) }} Boletos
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
                        {{ item.etiqueta }}: {{ item.porcentaje.toFixed(1).replace(/\.0$/, '') }}% ({{ formatearEntero(item.cantidadBoletos) }})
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
                        <th scope="col" class="tabla-rutas__th">Ingreso Tarifas (CLP)</th>
                        <th scope="col" class="tabla-rutas__th">Ingreso Extras (CLP)</th>
                        <th scope="col" class="tabla-rutas__th">Total Recaudado (CLP)</th>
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
                  Ingresos por Servicios Adicionales (Extras / Ancillaries)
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
        </section>
      </div>
    </div>
  </div>
</template>
