<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { routeLocationKey, routerKey } from 'vue-router'
import { calcularRangoPeriodo } from '../../services/reportes/reporteOperacionalService'
import {
  obtenerReporteFinanciero,
  OPCIONES_ESTADO_PAGO,
} from '../../services/reportes/reporteFinancieroService'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'
import { fechaLocal } from '../../utils/reportes/fechas'
import type { PeriodoOperacional } from '../../types/reportes/reporteOperacional'
import type {
  EstadoPagoFiltro,
  ReporteFinancieroResponse,
} from '../../types/reportes/reporteFinanciero'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string }>()
const emit = defineEmits<{
  volver: []
  'request-login': []
}>()

const route = inject(routeLocationKey, null)
const router = inject(routerKey, null)

const periodo = ref<PeriodoOperacional>('30d')
const pasarela = ref('')
const estadoPago = ref<EstadoPagoFiltro>('')

const datos = ref<ReporteFinancieroResponse | null>(null)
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

const opcionesPasarela = computed(() => {
  const lista = datos.value?.pasarelasDisponibles?.length
    ? datos.value.pasarelasDisponibles
    : ['FLOW']
  return lista.map((p) => ({ valor: p, etiqueta: p === 'FLOW' ? 'Flow' : p }))
})

const ANCHO_SVG = 640
const ALTO_SVG = 190
const PAD_IZQ = 48
const PAD_DER = 20
const PAD_SUP = 18
const PAD_INF = 18

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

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

type EstadoDelta = 'exito' | 'negativo' | 'neutro'

function formatearDelta(
  actual: number,
  valor: number | null | undefined,
  modo: 'porcentaje' | 'entero' | 'clp',
): { texto: string; anterior: string; estado: EstadoDelta } {
  if (valor === null || valor === undefined) {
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

function claseEstadoPago(estado: string): string {
  const normalizado = estado.toUpperCase()
  if (normalizado === 'PAGADO' || normalizado === 'APROBADO') return 'op-badge--exito'
  if (normalizado === 'RECHAZADO' || normalizado === 'FALLIDO') return 'op-badge--negativo'
  return 'op-badge--neutro'
}

async function sincronizarTokenCompartido() {
  tokenCompartido.value = await obtenerCredencial().catch(() => undefined)
}

async function consultar() {
  const id = ++solicitud
  error.value = ''
  cargando.value = true
  indiceHover.value = null

  const { desde, hasta } = calcularRangoPeriodo(periodo.value)
  try {
    const respuesta = await obtenerReporteFinanciero(
      {
        periodo: periodo.value,
        desde,
        hasta,
        ...(pasarela.value ? { pasarela: pasarela.value } : {}),
        ...(estadoPago.value ? { estadoPago: estadoPago.value } : {}),
      },
      tokenEfectivo.value,
    )
    if (id === solicitud) datos.value = respuesta
  } catch (e) {
    if (id === solicitud) {
      datos.value = null
      error.value = e instanceof Error ? e.message : 'No se pudo consultar el reporte financiero.'
    }
  } finally {
    if (id === solicitud) cargando.value = false
  }
}

function manejarVolver() {
  emit('volver')
  if (route?.name === 'reportes-financiero' && router) {
    void router.push({ name: 'reportes' })
  }
}

function exportarCsv() {
  if (!datos.value) return
  const filas = [
    ['Orden Flow', 'Reserva', 'Fecha/Hora', 'Medio de Pago', 'Monto CLP', 'Estado', 'Resultado'],
    ...datos.value.conciliacionTransacciones.map((t) => [
      t.ordenFlow,
      t.codigoReserva,
      t.fechaHora,
      t.medioPago,
      String(t.montoClp),
      t.estado,
      t.resultado,
    ]),
  ]
  const csv = filas.map((f) => f.map((c) => `"${c}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `reporte-financiero-${datos.value.desde}-${datos.value.hasta}.csv`
  enlace.click()
  URL.revokeObjectURL(url)
  aviso.value = `Reporte Financiero (${datos.value.desde} al ${datos.value.hasta}) exportado en formato CSV.`
}

// --- Geometría de barras apiladas (Confirmados + Pendientes/Expirados + Rechazados) ---
const maxMontoDiario = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  const max = Math.max(
    0,
    ...serie.map((d) => d.confirmadosClp + d.pendientesExpiradosClp + d.rechazadosClp),
  )
  return max > 0 ? max * 1.12 : 1
})

const barrasDiarias = computed(() => {
  const serie = datos.value?.evolucionDiaria ?? []
  const n = serie.length
  if (!n) return []

  const anchoUtil = ANCHO_SVG - PAD_IZQ - PAD_DER
  const altoUtil = ALTO_SVG - PAD_SUP - PAD_INF
  const paso = anchoUtil / n
  const anchoBarra = Math.max(6, Math.min(14, paso * 0.6))
  const hoyIso = fechaLocal(new Date())
  const base = PAD_SUP + altoUtil

  return serie.map((item, i) => {
    const cx = PAD_IZQ + paso * i + paso / 2
    const xBarra = cx - anchoBarra / 2
    const altoConf = (Math.max(0, item.confirmadosClp) / maxMontoDiario.value) * altoUtil
    const altoPend = (Math.max(0, item.pendientesExpiradosClp) / maxMontoDiario.value) * altoUtil
    const altoRech = (Math.max(0, item.rechazadosClp) / maxMontoDiario.value) * altoUtil
    const yConf = base - altoConf
    const yPend = yConf - altoPend
    const yRech = yPend - altoRech

    return {
      ...item,
      fechaEtiqueta: item.fecha === hoyIso ? 'Hoy' : formatearFechaCorta(item.fecha),
      cx,
      xBarra,
      anchoBarra,
      yConf,
      altoConf,
      yPend,
      altoPend,
      yRech,
      altoRech,
      yTotal: yRech,
    }
  })
})

const trazoTotal = computed(() => {
  const pts = barrasDiarias.value
  if (!pts.length) return ''
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.yTotal.toFixed(1)}`).join(' ')
})

const indiceDefecto = computed(() => {
  const pts = barrasDiarias.value
  if (!pts.length) return -1
  return Math.max(0, Math.floor(pts.length * 0.65))
})

const indiceActivo = computed(() => indiceHover.value ?? indiceDefecto.value)
const puntoActivo = computed(() => (indiceActivo.value >= 0 ? barrasDiarias.value[indiceActivo.value] : undefined))

const etiquetasEjeX = computed(() => {
  const pts = barrasDiarias.value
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
  const n = barrasDiarias.value.length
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

// --- Donut Participación por Medio de Pago ---
const RADIO_DONUT = 54
const CIRCUNFERENCIA = 2 * Math.PI * RADIO_DONUT
const CANTIDAD_COLORES_DONUT = 6

const mediosNormalizados = computed(() =>
  (datos.value?.participacionMediosPago ?? []).map((item, idx) => ({
    ...item,
    colorIdx: idx % CANTIDAD_COLORES_DONUT,
  })),
)

const segmentosDonut = computed(() => {
  const activos = mediosNormalizados.value.filter((e) => e.porcentaje > 0)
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

// --- Anillo KPI Tasa de Éxito ---
const RADIO_RING = 11
const CIRC_RING = 2 * Math.PI * RADIO_RING
const ringDasharray = computed(() => {
  const pct = Math.min(100, Math.max(0, datos.value?.kpis.tasaExitoPagoPct ?? 0)) / 100
  return `${(pct * CIRC_RING).toFixed(2)} ${CIRC_RING.toFixed(2)}`
})

const miniBarrasPagos = computed(() => {
  const serie = (datos.value?.evolucionDiaria ?? []).slice(-7)
  if (!serie.length) return []
  const max = Math.max(1, ...serie.map((d) => d.transaccionesTotales))
  return serie.map((d) => ({
    clave: d.fecha,
    alto: Math.max(20, Math.round((d.transaccionesTotales / max) * 100)),
  }))
})

const deltaRecaudacion = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.recaudacionConfirmadaClp, datos.value.kpis.deltaRecaudacionPct, 'clp')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaPagos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.pagosProcesados, datos.value.kpis.deltaPagosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaExito = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.tasaExitoPagoPct, datos.value.kpis.deltaTasaExitoPct, 'porcentaje')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaReembolsos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.reembolsosYCuponesClp, datos.value.kpis.deltaReembolsosPct, 'clp')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaExpiradas = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.reservasExpiradas, datos.value.kpis.deltaExpiradasPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)

const puntosSparkRecaudacion = computed(() =>
  construirSparkline((datos.value?.evolucionDiaria ?? []).map((d) => d.confirmadosClp)),
)
const puntosSparkExpiradas = computed(() =>
  construirSparkline((datos.value?.evolucionDiaria ?? []).map((d) => d.reservasExpiradas)),
)

watch([periodo, pasarela, estadoPago], () => {
  void consultar()
})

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

        <section class="reporte-tarjeta op-reporte" aria-label="Reporte Financiero y de Pagos">
          <header class="op-cabecera">
            <h1 class="op-cabecera__titulo">Reporte Financiero y de Pagos</h1>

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
                <span class="sr-only">Pasarela de pago</span>
                <select v-model="pasarela" :disabled="cargando" aria-label="Filtrar por pasarela">
                  <option value="">Pasarela: Todas</option>
                  <option v-for="p in opcionesPasarela" :key="p.valor" :value="p.valor">
                    Pasarela: {{ p.etiqueta }}
                  </option>
                </select>
              </label>

              <label class="op-control">
                <span class="sr-only">Estado de pago</span>
                <select v-model="estadoPago" :disabled="cargando" aria-label="Filtrar por estado de pago">
                  <option v-for="op in OPCIONES_ESTADO_PAGO" :key="op.valor" :value="op.valor">
                    Estado Pago: {{ op.etiqueta }}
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
            Consultando reporte financiero...
          </div>

          <template v-else-if="datos">
            <!-- Fila de 5 KPIs -->
            <section class="op-kpis" aria-label="Indicadores financieros clave">
              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Recaudación Confirmada (CLP)</span>
                <strong class="op-kpi__valor cm-kpi__valor">{{ formatearClp(datos.kpis.recaudacionConfirmadaClp) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaRecaudacion.anterior" class="op-kpi__sub">
                      {{ deltaRecaudacion.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaRecaudacion.estado}`">
                      {{ deltaRecaudacion.texto }}
                    </span>
                  </div>
                  <svg class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline v-if="puntosSparkRecaudacion" :points="puntosSparkRecaudacion" class="op-spark__verde" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Pagos Procesados</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.pagosProcesados) }}</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaPagos.anterior" class="op-kpi__sub">
                      {{ deltaPagos.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaPagos.estado}`">
                      {{ deltaPagos.texto }}
                    </span>
                  </div>
                  <div v-if="miniBarrasPagos.length" class="cm-minibarras" aria-hidden="true">
                    <span
                      v-for="bar in miniBarrasPagos"
                      :key="bar.clave"
                      class="cm-minibarras__barra"
                      :style="{ height: `${bar.alto}%` }"
                    />
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Tasa de Éxito de Pago</span>
                <strong class="op-kpi__valor">{{ datos.kpis.tasaExitoPagoPct.toFixed(1) }}%</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaExito.anterior" class="op-kpi__sub">
                      {{ deltaExito.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaExito.estado}`">
                      {{ deltaExito.texto }}
                    </span>
                  </div>
                  <svg class="fn-ring" viewBox="0 0 30 30" fill="none" aria-hidden="true">
                    <circle cx="15" cy="15" :r="RADIO_RING" stroke-width="3.5" class="fn-ring__fondo" />
                    <circle
                      cx="15"
                      cy="15"
                      :r="RADIO_RING"
                      stroke-width="3.5"
                      transform="rotate(-90 15 15)"
                      :stroke-dasharray="ringDasharray"
                      class="fn-ring__valor"
                    />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Reembolsos y Cupones (CLP)</span>
                <strong class="op-kpi__valor cm-kpi__valor">{{ formatearClp(datos.kpis.reembolsosYCuponesClp) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaReembolsos.anterior" class="op-kpi__sub">
                      {{ deltaReembolsos.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaReembolsos.estado}`">
                      {{ deltaReembolsos.texto }}
                    </span>
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Reservas Expiradas (No pagadas)</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.reservasExpiradas) }}</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaExpiradas.anterior" class="op-kpi__sub">
                      {{ deltaExpiradas.anterior }}
                    </span>
                    <span class="op-badge" :class="`op-badge--${deltaExpiradas.estado}`">
                      {{ deltaExpiradas.texto }}
                    </span>
                  </div>
                  <svg class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline v-if="puntosSparkExpiradas" :points="puntosSparkExpiradas" class="op-spark__rojo" />
                  </svg>
                </div>
              </article>
            </section>

            <!-- Fila media: Flujo diario + Participación por Medio de Pago -->
            <div class="op-grid-medio">
              <section class="op-card" aria-labelledby="titulo-flujo-recaudacion">
                <div class="op-card__cabecera">
                  <h2 id="titulo-flujo-recaudacion" class="op-card__titulo">
                    Flujo de Recaudación y Estado de Transacciones (Diario)
                  </h2>

                  <div class="resumen-card__leyenda">
                    <span class="leyenda-item">
                      <span class="leyenda-punto fn-dot--confirmado" />
                      Confirmados
                    </span>
                    <span class="leyenda-item">
                      <span class="leyenda-punto fn-dot--pendiente" />
                      Pendientes / Expirados
                    </span>
                    <span class="leyenda-item">
                      <span class="leyenda-punto fn-dot--rechazado" />
                      Rechazados
                    </span>
                  </div>
                </div>

                <p v-if="barrasDiarias.length === 0" class="op-estado-vacio">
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
                      aria-label="Flujo diario de recaudación por estado de transacción"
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
                          {{ formatearClpCompacto((pct / 100) * maxMontoDiario) }}
                        </text>
                      </g>

                      <rect
                        v-if="puntoActivo"
                        :x="puntoActivo.cx - 8"
                        :y="PAD_SUP"
                        width="16"
                        :height="ALTO_SVG - PAD_SUP - PAD_INF"
                        class="op-banda-activa"
                      />

                      <g v-for="bar in barrasDiarias" :key="bar.fecha">
                        <rect
                          :x="bar.xBarra"
                          :y="bar.yConf"
                          :width="bar.anchoBarra"
                          :height="bar.altoConf"
                          class="fn-bar-confirmado"
                        />
                        <rect
                          :x="bar.xBarra"
                          :y="bar.yPend"
                          :width="bar.anchoBarra"
                          :height="bar.altoPend"
                          class="fn-bar-pendiente"
                        />
                        <rect
                          :x="bar.xBarra"
                          :y="bar.yRech"
                          :width="bar.anchoBarra"
                          :height="bar.altoRech"
                          class="fn-bar-rechazado"
                        />
                      </g>

                      <path :d="trazoTotal" class="fn-linea-total" />

                      <circle
                        v-if="puntoActivo"
                        :cx="puntoActivo.cx"
                        :cy="puntoActivo.yTotal"
                        r="3.5"
                        class="op-punto-otp op-punto-otp--activo"
                      />
                    </svg>

                    <div
                      v-if="puntoActivo"
                      class="grafico__tooltip op-tooltip"
                      :style="{
                        left: `${(puntoActivo.cx / ANCHO_SVG) * 100}%`,
                        top: `${(puntoActivo.yTotal / ALTO_SVG) * 100}%`,
                      }"
                    >
                      <strong>
                        {{ formatearClpCompacto(puntoActivo.confirmadosClp) }} CLP | Confirmados: {{ formatearEntero(puntoActivo.transaccionesConfirmadas) }}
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

              <section class="op-card" aria-labelledby="titulo-medios-pago">
                <h2 id="titulo-medios-pago" class="op-card__titulo op-card__titulo--espacio">
                  Participación por Medio de Pago
                </h2>

                <p v-if="mediosNormalizados.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="op-donut-wrap">
                  <svg class="op-donut" viewBox="0 0 140 140" role="img" aria-label="Participación por medio de pago">
                    <g transform="rotate(-90 70 70)">
                      <circle
                        v-for="seg in segmentosDonut"
                        :key="seg.medioPago"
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
                    <li v-for="item in mediosNormalizados" :key="item.medioPago" class="op-donut-item">
                      <span class="leyenda-punto" :class="`cm-dot--${item.colorIdx}`" />
                      <span>
                        {{ item.medioPago }}: {{ item.porcentaje.toFixed(1).replace(/\.0$/, '') }}% ({{ formatearClpCompacto(item.montoClp) }})
                      </span>
                    </li>
                  </ul>
                </div>
              </section>
            </div>

            <!-- Fila inferior: Conciliación de Transacciones + Gestión de Devoluciones -->
            <div class="op-grid-inferior">
              <section class="op-card" aria-labelledby="titulo-conciliacion">
                <h2 id="titulo-conciliacion" class="op-card__titulo op-card__titulo--espacio">
                  Conciliación de Transacciones Recientes
                </h2>

                <p v-if="datos.conciliacionTransacciones.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <div v-else class="tabla-rutas__contenedor">
                  <table class="tabla-rutas op-tabla-rutas">
                    <thead>
                      <tr class="tabla-rutas__encabezado">
                        <th scope="col" class="tabla-rutas__th">Orden Flow</th>
                        <th scope="col" class="tabla-rutas__th">Reserva</th>
                        <th scope="col" class="tabla-rutas__th">Fecha/Hora</th>
                        <th scope="col" class="tabla-rutas__th">Medio de Pago</th>
                        <th scope="col" class="tabla-rutas__th">Monto (CLP)</th>
                        <th scope="col" class="tabla-rutas__th">Estado</th>
                        <th scope="col" class="tabla-rutas__th">Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr
                        v-for="tx in datos.conciliacionTransacciones"
                        :key="`${tx.ordenFlow}-${tx.codigoReserva}`"
                        class="tabla-rutas__fila"
                      >
                        <td class="tabla-rutas__td op-celda-fuerte">{{ tx.ordenFlow }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ tx.codigoReserva }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ tx.fechaHora }}</td>
                        <td class="tabla-rutas__td">{{ tx.medioPago }}</td>
                        <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearClp(tx.montoClp) }}</td>
                        <td class="tabla-rutas__td">
                          <span class="op-badge" :class="claseEstadoPago(tx.estado)">
                            {{ tx.estado }}
                          </span>
                        </td>
                        <td class="tabla-rutas__td">{{ tx.resultado }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section class="op-card" aria-labelledby="titulo-devoluciones">
                <h2 id="titulo-devoluciones" class="op-card__titulo op-card__titulo--espacio">
                  Gestión de Devoluciones y Cupones de Reembolso
                </h2>

                <div class="fn-devoluciones">
                  <div class="fn-devoluciones__fila">
                    <span class="fn-devoluciones__etiqueta">Cupones de Reembolso Emitidos</span>
                    <span class="fn-devoluciones__valor">
                      {{ formatearEntero(datos.gestionDevoluciones.cuponesEmitidosCantidad) }} cupones ({{ formatearClp(datos.gestionDevoluciones.cuponesEmitidosClp) }})
                    </span>
                  </div>

                  <div class="fn-devoluciones__fila">
                    <span class="fn-devoluciones__etiqueta">Cupones Utilizados</span>
                    <span class="fn-devoluciones__valor">
                      {{ formatearEntero(datos.gestionDevoluciones.cuponesUtilizadosCantidad) }} canjes ({{ formatearClp(datos.gestionDevoluciones.cuponesUtilizadosClp) }})
                    </span>
                  </div>

                  <div class="fn-devoluciones__fila">
                    <span class="fn-devoluciones__etiqueta">Estado de Cupones</span>
                    <span class="fn-devoluciones__valor">
                      {{ datos.gestionDevoluciones.porcentajeCanjeados.toFixed(0) }}% Canjeados | {{ datos.gestionDevoluciones.porcentajeVigentes.toFixed(0) }}% Vigentes
                    </span>
                  </div>

                  <div class="fn-devoluciones__fila">
                    <span class="fn-devoluciones__etiqueta">Principales motivos de reembolso</span>
                    <p v-if="datos.gestionDevoluciones.motivosReembolso.length === 0" class="op-estado-vacio">
                      Sin registros para el período seleccionado
                    </p>
                    <ul v-else class="fn-devoluciones__motivos">
                      <li
                        v-for="m in datos.gestionDevoluciones.motivosReembolso"
                        :key="m.motivo"
                        class="fn-devoluciones__valor"
                      >
                        {{ m.motivo }} ({{ m.porcentaje.toFixed(0) }}%)
                      </li>
                    </ul>
                  </div>
                </div>
              </section>
            </div>
          </template>

          <div v-else class="reporte-estado">
            Sin datos financieros para mostrar.
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
