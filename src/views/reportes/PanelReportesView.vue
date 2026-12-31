<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import '../../styles/reportes.css'

interface MetricaDia {
  vuelosOperados: string
  variacionVuelos: string
  reservasConfirmadas: string
  variacionReservas: string
  ingresosProcesados: string
  variacionIngresos: string
  ocupacionPromedio: string
  variacionOcupacion: string
}

const emit = defineEmits<{ operacional: []; comercial: []; financiero: []; fidelizacion: []; filtros: [] }>()

const aviso = ref<string | null>(null)

const NOMBRES_DIAS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
]

const NOMBRES_MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
]

const fechaReferencia = ref<Date>(new Date())

// Calcula dinámicamente los 2 días anteriores y el día de hoy
const diasDisponibles = computed(() => {
  const hoy = fechaReferencia.value
  const resultado: {
    key: string
    etiqueta: string
    fechaCompleta: string
    diaAnterior: string
  }[] = []

  for (let offset = 2; offset >= 0; offset--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - offset)
    const fechaAnterior = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - offset - 1)

    const nombreDia = NOMBRES_DIAS[fecha.getDay()]
    const numeroDia = fecha.getDate()
    const nombreMes = NOMBRES_MESES[fecha.getMonth()]

    const nombreAnterior = NOMBRES_DIAS[fechaAnterior.getDay()].toLowerCase()
    const numeroAnterior = fechaAnterior.getDate()

    resultado.push({
      key: `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(numeroDia).padStart(2, '0')}`,
      etiqueta: offset === 0 ? 'Hoy' : `${nombreDia} ${numeroDia}`,
      fechaCompleta: `${nombreDia} ${numeroDia} de ${nombreMes}`,
      diaAnterior: `${nombreAnterior} ${numeroAnterior}`,
    })
  }

  return resultado
})

const diaSeleccionadoKey = ref<string>('')
const horaActualizacion = ref<string>('')

function actualizarMarcaTiempo() {
  const ahora = new Date()
  fechaReferencia.value = ahora
  const horas = String(ahora.getHours()).padStart(2, '0')
  const minutos = String(ahora.getMinutes()).padStart(2, '0')
  horaActualizacion.value = `Actualizado hoy, ${horas}:${minutos}`
}

onMounted(() => {
  actualizarMarcaTiempo()
  const ultimo = diasDisponibles.value[diasDisponibles.value.length - 1]
  if (ultimo) {
    diaSeleccionadoKey.value = ultimo.key
  }
})

const diaActivoInfo = computed(() => {
  return (
    diasDisponibles.value.find((d) => d.key === diaSeleccionadoKey.value) ||
    diasDisponibles.value[diasDisponibles.value.length - 1]
  )
})

// Datos simulados diarios por índice relativo (0: anteayer, 1: ayer, 2: hoy)
const datosPorIndice: MetricaDia[] = [
  {
    vuelosOperados: '6',
    variacionVuelos: '2,0%',
    reservasConfirmadas: '142',
    variacionReservas: '4,4%',
    ingresosProcesados: '$4.260.000',
    variacionIngresos: '5,1%',
    ocupacionPromedio: '69,5%',
    variacionOcupacion: '1,2%',
  },
  {
    vuelosOperados: '7',
    variacionVuelos: '16,7%',
    reservasConfirmadas: '158',
    variacionReservas: '11,3%',
    ingresosProcesados: '$4.740.000',
    variacionIngresos: '11,3%',
    ocupacionPromedio: '71,8%',
    variacionOcupacion: '2,3%',
  },
  {
    vuelosOperados: '8',
    variacionVuelos: '14,3%',
    reservasConfirmadas: '176',
    variacionReservas: '11,4%',
    ingresosProcesados: '$5.280.000',
    variacionIngresos: '11,4%',
    ocupacionPromedio: '74,2%',
    variacionOcupacion: '2,4%',
  },
]

const metricasActuales = computed<MetricaDia>(() => {
  const idx = diasDisponibles.value.findIndex((d) => d.key === diaSeleccionadoKey.value)
  return datosPorIndice[idx >= 0 ? idx : 2]
})

function seleccionarDia(key: string) {
  diaSeleccionadoKey.value = key
  actualizarMarcaTiempo()
}

/* ============================================================
 * Datos mock (reemplazar por llamadas al backend / panelReportes.ts)
 * ============================================================ */

// --- Gráfico Ingresos y reservas ---
const ANCHO_GRAFICO = 1000
const ALTO_GRAFICO = 220
const MARGEN_X = 36
const MARGEN_SUP = 18
const MARGEN_INF = 12

interface PuntoGrafico {
  x: number
  yIngresos: number
  yReservas: number
}

function aNumero(texto: string): number {
  return Number(texto.replace(/[^\d,]/g, '').replace(/\./g, '').replace(',', '.'))
}

const indiceDiaActivo = computed(() => {
  const idx = diasDisponibles.value.findIndex((d) => d.key === diaSeleccionadoKey.value)
  return idx >= 0 ? idx : 2
})

const HORAS_DEL_DIA = 24

// Series normalizadas (0..1) generadas de forma determinista para las 24 horas de cada día
const series = computed(() => {
  const n = HORAS_DEL_DIA
  const semilla = indiceDiaActivo.value * 1.7 + 0.6
  const ingresos: number[] = []
  const reservas: number[] = []

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const base = 0.2 + 0.58 * t
    const ondaIng = 0.07 * Math.sin(i * 0.55 + semilla) + 0.035 * Math.sin(i * 1.3 + semilla * 2)
    const ondaRes = 0.05 * Math.sin(i * 0.6 + semilla + 0.8) + 0.03 * Math.sin(i * 1.2 + semilla)
    ingresos.push(Math.min(0.95, Math.max(0.06, base + ondaIng)))
    reservas.push(Math.min(0.9, Math.max(0.04, base * 0.78 - 0.04 + ondaRes)))
  }
  return { ingresos, reservas }
})

const puntos = computed<PuntoGrafico[]>(() => {
  const n = HORAS_DEL_DIA
  const util = ALTO_GRAFICO - MARGEN_SUP - MARGEN_INF
  return series.value.ingresos.map((vi, i) => ({
    x: MARGEN_X + (i / (n - 1)) * (ANCHO_GRAFICO - MARGEN_X * 2),
    yIngresos: MARGEN_SUP + (1 - vi) * util,
    yReservas: MARGEN_SUP + (1 - series.value.reservas[i]) * util,
  }))
})

// Curva suave (Catmull-Rom -> Bézier cúbica)
function trazoSuave(coords: { x: number; y: number }[]): string {
  if (coords.length < 2) return ''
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

const lineaIngresos = computed(() => trazoSuave(puntos.value.map((p) => ({ x: p.x, y: p.yIngresos }))))
const lineaReservas = computed(() => trazoSuave(puntos.value.map((p) => ({ x: p.x, y: p.yReservas }))))
const areaIngresos = computed(() => {
  const pts = puntos.value
  if (!pts.length) return ''
  const base = ALTO_GRAFICO
  return `${lineaIngresos.value} L ${pts[pts.length - 1].x.toFixed(1)} ${base} L ${pts[0].x.toFixed(1)} ${base} Z`
})

// Etiquetas del eje X: tramos horarios del día
const etiquetasX = computed(() => {
  const n = HORAS_DEL_DIA
  return [0, 6, 12, 18, 23].map((hora) => ({
    texto: `${String(hora).padStart(2, '0')}:00`,
    izquierda: ((MARGEN_X + (hora / (n - 1)) * (ANCHO_GRAFICO - MARGEN_X * 2)) / ANCHO_GRAFICO) * 100,
  }))
})

// Punto activo (por defecto ~18:00, o el que esté bajo el cursor)
const indiceDefecto = computed(() => Math.min(18, HORAS_DEL_DIA - 1))
const indiceHover = ref<number | null>(null)
const indiceActivo = computed(() => indiceHover.value ?? indiceDefecto.value)
const puntoActivo = computed(() => puntos.value[indiceActivo.value])

const lienzoGrafico = ref<HTMLElement | null>(null)

function alMoverGrafico(evento: MouseEvent) {
  const el = lienzoGrafico.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const xSvg = ((evento.clientX - rect.left) / rect.width) * ANCHO_GRAFICO
  const n = HORAS_DEL_DIA
  const idx = Math.round(((xSvg - MARGEN_X) / (ANCHO_GRAFICO - MARGEN_X * 2)) * (n - 1))
  indiceHover.value = Math.min(n - 1, Math.max(0, idx))
}

function alSalirGrafico() {
  indiceHover.value = null
}

// Valores horarios para el tooltip (reparten el total del día según la serie)
const tooltip = computed(() => {
  const i = indiceActivo.value
  const totalIng = aNumero(metricasActuales.value.ingresosProcesados)
  const totalRes = aNumero(metricasActuales.value.reservasConfirmadas)
  const sumaIng = series.value.ingresos.reduce((a, b) => a + b, 0)
  const sumaRes = series.value.reservas.reduce((a, b) => a + b, 0)
  return {
    fecha: `${String(i).padStart(2, '0')}:00 hrs`,
    ingresos: `$${Math.round((totalIng * series.value.ingresos[i]) / sumaIng).toLocaleString('es-CL')}`,
    reservas: Math.round((totalRes * series.value.reservas[i]) / sumaRes).toLocaleString('es-CL'),
  }
})

// --- Estado de pagos ---
interface EstadoPagos {
  aprobados: number
  pendientes: number
  rechazados: number
  variacionAprobacion: string
}

const pagosPorIndice: EstadoPagos[] = [
  { aprobados: 142, pendientes: 7, rechazados: 4, variacionAprobacion: '1,4%' },
  { aprobados: 158, pendientes: 6, rechazados: 3, variacionAprobacion: '1,8%' },
  { aprobados: 176, pendientes: 5, rechazados: 3, variacionAprobacion: '2,1%' },
]

const pagosActuales = computed(() => {
  const p = pagosPorIndice[indiceDiaActivo.value]
  const total = p.aprobados + p.pendientes + p.rechazados
  return {
    total: total.toLocaleString('es-CL'),
    porcentajeAprobados: ((p.aprobados / total) * 100).toLocaleString('es-CL', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }),
    variacion: p.variacionAprobacion,
    filas: [
      { clave: 'aprobados', etiqueta: 'Aprobados', cantidad: p.aprobados.toLocaleString('es-CL') },
      { clave: 'pendientes', etiqueta: 'Pendientes', cantidad: p.pendientes.toLocaleString('es-CL') },
      { clave: 'rechazados', etiqueta: 'Rechazados', cantidad: p.rechazados.toLocaleString('es-CL') },
    ],
  }
})

// --- Rutas con mayor ocupación ---
interface RutaOcupacion {
  codigo: string
  detalle: string
  ocupacion: number
}

const rutasPorIndice: RutaOcupacion[][] = [
  [
    { codigo: 'SCL → CJC', detalle: 'Santiago — Calama', ocupacion: 76.0 },
    { codigo: 'SCL → PMC', detalle: 'Santiago — Puerto Montt', ocupacion: 72.5 },
    { codigo: 'SCL → ZCO', detalle: 'Santiago — Temuco', ocupacion: 68.4 },
    { codigo: 'SCL → ANF', detalle: 'Santiago — Antofagasta', ocupacion: 61.2 },
  ],
  [
    { codigo: 'SCL → CJC', detalle: 'Santiago — Calama', ocupacion: 78.2 },
    { codigo: 'SCL → PMC', detalle: 'Santiago — Puerto Montt', ocupacion: 74.0 },
    { codigo: 'SCL → ZCO', detalle: 'Santiago — Temuco', ocupacion: 70.5 },
    { codigo: 'SCL → ANF', detalle: 'Santiago — Antofagasta', ocupacion: 64.5 },
  ],
  [
    { codigo: 'SCL → CJC', detalle: 'Santiago — Calama', ocupacion: 80.5 },
    { codigo: 'SCL → PMC', detalle: 'Santiago — Puerto Montt', ocupacion: 76.4 },
    { codigo: 'SCL → ZCO', detalle: 'Santiago — Temuco', ocupacion: 72.0 },
    { codigo: 'SCL → ANF', detalle: 'Santiago — Antofagasta', ocupacion: 67.8 },
  ],
]

const rutasActuales = computed(() =>
  rutasPorIndice[indiceDiaActivo.value].map((r, i) => ({
    ...r,
    posicion: String(i + 1).padStart(2, '0'),
    porcentaje: `${r.ocupacion.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
  })),
)

function verTodasLasRutas() {
  aviso.value = 'Abriendo listado completo de rutas por ocupación...'
}

function abrirOperacional() {
  emit('operacional')
}

function abrirComercial() {
  emit('comercial')
}

function abrirFinanciero() {
  emit('financiero')
}

function abrirFidelizacion() {
  emit('fidelizacion')
}

function abrirFiltros() {
  emit('filtros')
}
</script>

<template>
  <div class="pagina-panel-reportes modulo-reportes">
    <div class="panel-reportes">
      <div class="panel-reportes__contenido">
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

        <!-- Barra superior: Título + Hora actualización + Selector de últimos 3 días -->
        <div class="panel-top">
          <h1 class="panel-top__titulo">Reportes y estadísticas</h1>

          <div class="panel-top__controles">
            <span class="panel-top__actualizado">{{ horaActualizacion }}</span>

            <div class="selector-meses" role="group" aria-label="Seleccionar día">
              <button
                v-for="dia in diasDisponibles"
                :key="dia.key"
                type="button"
                class="selector-meses__btn"
                :class="{ 'selector-meses__btn--activo': dia.key === diaSeleccionadoKey }"
                @click="seleccionarDia(dia.key)"
              >
                {{ dia.etiqueta }}
              </button>
            </div>
          </div>
        </div>

        <!-- Fila de botones de acción alineados a la derecha -->
        <div class="panel-acciones">
          <button
            type="button"
            class="btn-primario"
            @click="abrirOperacional"
          >
            Reporte operacional
          </button>
          <button
            type="button"
            class="btn-primario"
            @click="abrirComercial"
          >
            Reporte comercial
          </button>
          <button
            type="button"
            class="btn-primario"
            @click="abrirFinanciero"
          >
            Reporte financiero
          </button>
          <button
            type="button"
            class="btn-primario"
            @click="abrirFidelizacion"
          >
            Marketing y fidelización
          </button>
          <button
            type="button"
            class="btn-primario"
            @click="abrirFiltros"
          >
            Filtrar reportes
          </button>
        </div>

        <!-- Grilla de 4 KPIs (2x2) -->
        <section class="kpis-grid" aria-label="Indicadores principales">
          <article class="kpi-card">
            <span class="kpi-card__etiqueta">Vuelos operados</span>
            <strong class="kpi-card__valor">{{ metricasActuales.vuelosOperados }}</strong>
            <div class="kpi-card__tendencia">
              <span class="kpi-card__positivo">↑ {{ metricasActuales.variacionVuelos }}</span>
              <span class="kpi-card__periodo">en el día</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__etiqueta">Reservas confirmadas</span>
            <strong class="kpi-card__valor">{{ metricasActuales.reservasConfirmadas }}</strong>
            <div class="kpi-card__tendencia">
              <span class="kpi-card__positivo">↑ {{ metricasActuales.variacionReservas }}</span>
              <span class="kpi-card__periodo">en el día</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__etiqueta">Ingresos procesados</span>
            <strong class="kpi-card__valor">{{ metricasActuales.ingresosProcesados }}</strong>
            <div class="kpi-card__tendencia">
              <span class="kpi-card__positivo">↑ {{ metricasActuales.variacionIngresos }}</span>
              <span class="kpi-card__periodo">en el día</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__etiqueta">Ocupación promedio</span>
            <strong class="kpi-card__valor">{{ metricasActuales.ocupacionPromedio }}</strong>
            <div class="kpi-card__tendencia">
              <span class="kpi-card__positivo">↑ {{ metricasActuales.variacionOcupacion }}</span>
              <span class="kpi-card__periodo">en el día</span>
            </div>
          </article>
        </section>

        <!-- Tarjeta inferior: Ingresos y reservas -->
        <section class="resumen-card" aria-labelledby="titulo-ingresos-reservas">
          <div class="resumen-card__cabecera">
            <div>
              <h2 id="titulo-ingresos-reservas" class="resumen-card__titulo">
                Ingresos y reservas
              </h2>
              <p v-if="diaActivoInfo" class="resumen-card__subtitulo">
                {{ diaActivoInfo.fechaCompleta }} · comparación con {{ diaActivoInfo.diaAnterior }}
              </p>
            </div>

            <div class="resumen-card__leyenda" aria-label="Leyenda">
              <span class="leyenda-item">
                <span class="leyenda-punto leyenda-punto--ingresos" />
                Ingresos
              </span>
              <span class="leyenda-item">
                <span class="leyenda-punto leyenda-punto--reservas" />
                Reservas
              </span>
            </div>
          </div>

          <div class="resumen-card__cifra-principal">
            {{ metricasActuales.ingresosProcesados }}
          </div>
          <p class="resumen-card__cifra-etiqueta">Ingresos totales</p>

          <div class="grafico">
            <div
              ref="lienzoGrafico"
              class="grafico__lienzo"
              @mousemove="alMoverGrafico"
              @mouseleave="alSalirGrafico"
            >
              <svg
                :viewBox="`0 0 ${ANCHO_GRAFICO} ${ALTO_GRAFICO}`"
                class="grafico__svg"
                role="img"
                aria-label="Gráfico de ingresos y reservas del día"
              >
                <defs>
                  <linearGradient id="gradiente-ingresos" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#005ce6" stop-opacity="0.18" />
                    <stop offset="100%" stop-color="#005ce6" stop-opacity="0" />
                  </linearGradient>
                </defs>

                <path :d="areaIngresos" fill="url(#gradiente-ingresos)" />
                <path :d="lineaReservas" class="grafico__linea grafico__linea--reservas" />
                <path :d="lineaIngresos" class="grafico__linea grafico__linea--ingresos" />

                <circle
                  v-if="puntoActivo"
                  :cx="puntoActivo.x"
                  :cy="puntoActivo.yIngresos"
                  r="5"
                  class="grafico__marcador"
                />
              </svg>

              <div
                v-if="puntoActivo && indiceHover !== null"
                class="grafico__tooltip"
                :style="{
                  left: `${(puntoActivo.x / ANCHO_GRAFICO) * 100}%`,
                  top: `${(puntoActivo.yIngresos / ALTO_GRAFICO) * 100}%`,
                }"
              >
                <strong>{{ tooltip.fecha }}</strong>
                <span><i class="leyenda-punto leyenda-punto--ingresos" /> {{ tooltip.ingresos }}</span>
                <span><i class="leyenda-punto leyenda-punto--reservas" /> {{ tooltip.reservas }}</span>
              </div>
            </div>

            <div class="grafico__ejes" aria-hidden="true">
              <span
                v-for="etiqueta in etiquetasX"
                :key="etiqueta.texto"
                class="grafico__eje-x"
                :style="{ left: `${etiqueta.izquierda}%` }"
              >
                {{ etiqueta.texto }}
              </span>
            </div>
          </div>
        </section>

        <!-- Estado de pagos -->
        <section class="resumen-card resumen-card--separada" aria-labelledby="titulo-estado-pagos">
          <div class="resumen-card__cabecera resumen-card__cabecera--centrada">
            <div>
              <h2 id="titulo-estado-pagos" class="resumen-card__titulo">Estado de pagos</h2>
              <p class="resumen-card__subtitulo">Transacciones del día</p>
            </div>
            <strong class="pagos__total">{{ pagosActuales.total }}</strong>
          </div>

          <div class="pagos__cuerpo">
            <div class="pagos__porcentaje">
              <span class="pagos__porcentaje-valor">{{ pagosActuales.porcentajeAprobados }}%</span>
              <span class="pagos__porcentaje-etiqueta">Aprobados</span>
            </div>

            <ul class="pagos__lista">
              <li v-for="fila in pagosActuales.filas" :key="fila.clave" class="pagos__fila">
                <span class="pagos__fila-nombre">
                  <i class="pagos__punto" :class="`pagos__punto--${fila.clave}`" />
                  {{ fila.etiqueta }}
                </span>
                <span class="pagos__fila-cantidad">{{ fila.cantidad }}</span>
              </li>
            </ul>
          </div>

          <div class="pagos__nota" role="note">
            <span class="pagos__nota-icono" aria-hidden="true" />
            La tasa de aprobación subió {{ pagosActuales.variacion }} respecto al periodo anterior.
          </div>
        </section>

        <!-- Rutas con mayor ocupación -->
        <section class="resumen-card resumen-card--separada" aria-labelledby="titulo-rutas">
          <div class="resumen-card__cabecera resumen-card__cabecera--centrada">
            <div>
              <h2 id="titulo-rutas" class="resumen-card__titulo">Rutas con mayor ocupación</h2>
              <p class="resumen-card__subtitulo">Según reservas confirmadas</p>
            </div>
            <button type="button" class="enlace-accion" @click="verTodasLasRutas">Ver todas</button>
          </div>

          <ol class="rutas">
            <li v-for="(ruta, i) in rutasActuales" :key="ruta.codigo" class="rutas__fila">
              <span class="rutas__posicion">{{ ruta.posicion }}</span>
              <div class="rutas__info">
                <span class="rutas__codigo">{{ ruta.codigo }}</span>
                <span class="rutas__detalle">{{ ruta.detalle }}</span>
              </div>
              <div
                class="rutas__barra"
                role="progressbar"
                :aria-valuenow="ruta.ocupacion"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-label="`Ocupación ${ruta.codigo}`"
              >
                <div
                  class="rutas__barra-relleno"
                  :style="{ width: `${ruta.ocupacion}%`, opacity: 1 - i * 0.12 }"
                />
              </div>
              <span class="rutas__porcentaje">{{ ruta.porcentaje }}</span>
            </li>
          </ol>
        </section>
      </div>
    </div>
  </div>
</template>