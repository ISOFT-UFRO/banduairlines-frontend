<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import { calcularRangoPeriodo } from '../../services/reportes/reporteOperacionalService'
import {
  obtenerPromocionesActivas,
  obtenerReporteFidelizacion,
  OPCIONES_NIVEL_SOCIO,
} from '../../services/reportes/reporteFidelizacionService'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'
import { fechaLocal } from '../../utils/reportes/fechas'
import type { PeriodoOperacional } from '../../types/reportes/reporteOperacional'
import type {
  NivelSocioFiltro,
  PromocionCatalogoApi,
  ReporteFidelizacionResponse,
} from '../../types/reportes/reporteFidelizacion'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string }>()
const emit = defineEmits<{
  volver: []
  'request-login': []
}>()

const route = inject(routeLocationKey, null)
const router = inject(routerKey, null)

const periodo = ref<PeriodoOperacional>('30d')
const nivelSocio = ref<NivelSocioFiltro>('')
const promocionId = ref<number | ''>('')

const promociones = ref<PromocionCatalogoApi[]>([])
const datos = ref<ReporteFidelizacionResponse | null>(null)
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
const PAD_DER = 20
const PAD_SUP = 18
const PAD_INF = 18

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const ETIQUETA_NIVEL: Record<string, string> = {
  BASICO: 'Básico',
  PLATA: 'Plata',
  ORO: 'Oro',
  PLATINO: 'Platino',
}

const ETIQUETA_MOVIMIENTO: Record<string, string> = {
  ACUMULACION: 'Acumulación por Vuelo',
  CANJE: 'Canje de Millas',
  AJUSTE: 'Ajustes de Programa',
  EXPIRACION: 'Expiración de Millas',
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

type EstadoDelta = 'exito' | 'negativo' | 'neutro'

function formatearDeltaEntero(
  actual: number,
  valor: number | null | undefined,
): { texto: string; anterior: string; estado: EstadoDelta } {
  if (valor === null || valor === undefined) {
    return { texto: 'Sin período previo', anterior: '', estado: 'neutro' }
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

async function cargarPromociones() {
  try {
    promociones.value = await obtenerPromocionesActivas(tokenEfectivo.value)
  } catch {
    promociones.value = []
  }
}

async function consultar() {
  const id = ++solicitud
  error.value = ''
  cargando.value = true
  indiceHover.value = null

  const { desde, hasta } = calcularRangoPeriodo(periodo.value)
  try {
    const respuesta = await obtenerReporteFidelizacion(
      {
        periodo: periodo.value,
        desde,
        hasta,
        ...(nivelSocio.value ? { nivelSocio: nivelSocio.value } : {}),
        ...(typeof promocionId.value === 'number' ? { promocionId: promocionId.value } : {}),
      },
      tokenEfectivo.value,
    )
    if (id === solicitud) datos.value = respuesta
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

function exportarCsv() {
  if (!datos.value) return
  const filas = [
    ['Codigo Promo', 'Tipo Descuento', 'Valor', 'Usos Actuales', 'Usos Maximos', 'Total Descontado CLP', 'Ingreso Generado CLP'],
    ...datos.value.efectividadPromociones.map((p) => [
      p.codigo,
      p.tipoDescuento,
      formatearValorDescuento(p.tipoDescuento, p.valor),
      String(p.usosActuales),
      p.usosMaximos === null ? 'Sin limite' : String(p.usosMaximos),
      String(p.totalDescontadoClp),
      String(p.ingresoGeneradoClp),
    ]),
  ]
  const csv = filas.map((f) => f.map((c) => `"${c}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `reporte-fidelizacion-${datos.value.desde}-${datos.value.hasta}.csv`
  enlace.click()
  URL.revokeObjectURL(url)
  aviso.value = `Reporte de Marketing y Fidelización (${datos.value.desde} al ${datos.value.hasta}) exportado en formato CSV.`
}

// --- Balance de Millas (Acumulación vs Canjes) ---
const maxMillasGrafico = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  const max = Math.max(
    0,
    ...serie.flatMap((d) => [d.millasAcumuladas, d.millasCanjeadas]),
  )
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
    const yAcum = PAD_SUP + (1 - Math.max(0, item.millasAcumuladas) / maxMillasGrafico.value) * altoUtil
    const yCanj = PAD_SUP + (1 - Math.max(0, item.millasCanjeadas) / maxMillasGrafico.value) * altoUtil
    return {
      ...item,
      fechaEtiqueta: item.fecha === hoyIso ? 'Hoy' : formatearFechaCorta(item.fecha),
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

// --- Donut Socios por Nivel ---
const RADIO_DONUT = 54
const CIRCUNFERENCIA = 2 * Math.PI * RADIO_DONUT
const PALETA_NIVELES = [0, 1, 5, 3, 2, 4]

const nivelesNormalizados = computed(() =>
  (datos.value?.sociosPorNivel ?? []).map((item, idx) => ({
    ...item,
    etiqueta: etiquetaNivel(item.nivel),
    colorIdx: PALETA_NIVELES[idx % PALETA_NIVELES.length],
  })),
)

const segmentosDonut = computed(() => {
  const activos = nivelesNormalizados.value.filter((e) => e.porcentaje > 0)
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

const maxMillasMovimiento = computed(() => {
  const lista = datos.value?.movimientosMillasPorTipo ?? []
  return Math.max(1, ...lista.map((m) => m.millas))
})

const miniBarrasMillas = computed(() => {
  const serie = (datos.value?.evolucionDiaria ?? []).slice(-7)
  if (!serie.length) return []
  const max = Math.max(1, ...serie.map((d) => d.millasAcumuladas))
  return serie.map((d) => ({
    clave: d.fecha,
    alto: Math.max(20, Math.round((d.millasAcumuladas / max) * 100)),
  }))
})

const deltaNuevosSocios = computed(() =>
  datos.value
    ? formatearDeltaEntero(datos.value.kpis.nuevosSocios, datos.value.kpis.deltaNuevosSociosPct)
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaSociosActivos = computed(() =>
  datos.value
    ? formatearDeltaEntero(datos.value.kpis.sociosActivosTotales, datos.value.kpis.deltaSociosActivosPct)
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaMillasAcum = computed(() =>
  datos.value
    ? formatearDeltaEntero(datos.value.kpis.millasAcumuladas, datos.value.kpis.deltaMillasAcumuladasPct)
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaMillasCanj = computed(() =>
  datos.value
    ? formatearDeltaEntero(datos.value.kpis.millasCanjeadas, datos.value.kpis.deltaMillasCanjeadasPct)
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaCupones = computed(() =>
  datos.value
    ? formatearDeltaEntero(datos.value.kpis.cuponesPromocionalesUsados, datos.value.kpis.deltaCuponesUsadosPct)
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)

const puntosSparkSocios = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  if (!serie.some((d) => typeof d.nuevosSocios === 'number')) return ''
  return construirSparkline(serie.map((d) => d.nuevosSocios ?? 0))
})

const puntosSparkCanjes = computed(() =>
  construirSparkline((datos.value?.evolucionDiaria ?? []).map((d) => d.millasCanjeadas)),
)

const puntosSparkCupones = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  if (!serie.some((d) => typeof d.usosCupones === 'number')) return ''
  return construirSparkline(serie.map((d) => d.usosCupones ?? 0))
})

watch([periodo, nivelSocio, promocionId], () => {
  void consultar()
})

watch(tokenEfectivo, () => {
  void cargarPromociones()
  void consultar()
})

onMounted(async () => {
  await sincronizarTokenCompartido()
  window.addEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
  void cargarPromociones()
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

        <section class="reporte-tarjeta op-reporte" aria-label="Reporte de Marketing y Fidelización">
          <header class="op-cabecera">
            <h1 class="op-cabecera__titulo">Reporte de Marketing y Fidelización</h1>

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
                <span class="sr-only">Nivel de socio</span>
                <select v-model="nivelSocio" :disabled="cargando" aria-label="Filtrar por nivel de socio">
                  <option v-for="op in OPCIONES_NIVEL_SOCIO" :key="op.valor" :value="op.valor">
                    Nivel Socio: {{ op.etiqueta }}
                  </option>
                </select>
              </label>

              <label class="op-control">
                <span class="sr-only">Promoción</span>
                <select v-model="promocionId" :disabled="cargando" aria-label="Filtrar por promoción">
                  <option value="">Promoción: Todas</option>
                  <option v-for="p in promociones" :key="p.id" :value="p.id">
                    Promoción: {{ p.codigo }}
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
                    Balance de Millas: Acumulación vs Canjes ({{
                      periodo === '30d' ? 'Últimos 30 días' : periodo === '14d' ? 'Últimos 14 días' : 'Últimos 7 días'
                    }})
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
                        +{{ formatearEntero(puntoActivo.millasAcumuladas) }} Millas Acumuladas | -{{ formatearEntero(puntoActivo.millasCanjeadas) }} Canjeadas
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
                        {{ item.etiqueta }}: {{ item.porcentaje.toFixed(1).replace(/\.0$/, '') }}% ({{ formatearEntero(item.cantidadSocios) }} socios)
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
                        <th scope="col" class="tabla-rutas__th">Total Descontado (CLP)</th>
                        <th scope="col" class="tabla-rutas__th">Ingreso Generado (CLP)</th>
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
        </section>
      </div>
    </div>
  </div>
</template>
