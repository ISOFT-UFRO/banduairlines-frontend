<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import FooterReportes from '../components/FooterReportes.vue'
import HeaderReportes from '../components/HeaderReportes.vue'

interface MetricaMes {
  vuelosOperados: string
  variacionVuelos: string
  reservasConfirmadas: string
  variacionReservas: string
  ingresosProcesados: string
  variacionIngresos: string
  ocupacionPromedio: string
  variacionOcupacion: string
}

const aviso = ref<string | null>(null)

const NOMBRES_MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

// Calcula dinámicamente los 2 meses anteriores y el mes actual
const mesesDisponibles = computed(() => {
  const hoy = new Date()
  const resultado: { key: string; nombre: string; anio: number; mesAnterior: string }[] = []

  for (let offset = 2; offset >= 0; offset--) {
    const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - offset, 1)
    const fechaAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - offset - 1, 1)
    const nombre = NOMBRES_MESES[fecha.getMonth()]
    const mesAnterior = NOMBRES_MESES[fechaAnterior.getMonth()].toLowerCase()

    resultado.push({
      key: `${fecha.getFullYear()}-${fecha.getMonth()}`,
      nombre,
      anio: fecha.getFullYear(),
      mesAnterior,
    })
  }

  return resultado
})

const mesSeleccionadoKey = ref<string>('')
const horaActualizacion = ref<string>('')

function actualizarMarcaTiempo() {
  const ahora = new Date()
  const horas = String(ahora.getHours()).padStart(2, '0')
  const minutos = String(ahora.getMinutes()).padStart(2, '0')
  horaActualizacion.value = `Actualizado hoy, ${horas}:${minutos}`
}

onMounted(() => {
  // Selecciona el mes actual por defecto (el último del arreglo de 3 meses)
  const ultimo = mesesDisponibles.value[mesesDisponibles.value.length - 1]
  if (ultimo) {
    mesSeleccionadoKey.value = ultimo.key
  }
  actualizarMarcaTiempo()
})

const mesActivoInfo = computed(() => {
  return (
    mesesDisponibles.value.find((m) => m.key === mesSeleccionadoKey.value) ||
    mesesDisponibles.value[mesesDisponibles.value.length - 1]
  )
})

// Datos simulados por índice relativo (0: hace 2 meses, 1: mes anterior, 2: mes actual)
const datosPorIndice: MetricaMes[] = [
  {
    vuelosOperados: '1.142',
    variacionVuelos: '5,1%',
    reservasConfirmadas: '28.410',
    variacionReservas: '7,4%',
    ingresosProcesados: '$2.110 M',
    variacionIngresos: '6,8%',
    ocupacionPromedio: '79,4%',
    variacionOcupacion: '1,2%',
  },
  {
    vuelosOperados: '1.184',
    variacionVuelos: '6,9%',
    reservasConfirmadas: '28.972',
    variacionReservas: '9,3%',
    ingresosProcesados: '$2.250 M',
    variacionIngresos: '8,5%',
    ocupacionPromedio: '81,1%',
    variacionOcupacion: '1,5%',
  },
  {
    vuelosOperados: '1.284',
    variacionVuelos: '8,4%',
    reservasConfirmadas: '32.651',
    variacionReservas: '12,7%',
    ingresosProcesados: '$2.480 M',
    variacionIngresos: '10,2%',
    ocupacionPromedio: '82,6%',
    variacionOcupacion: '1,8%',
  },
]

const metricasActuales = computed<MetricaMes>(() => {
  const idx = mesesDisponibles.value.findIndex((m) => m.key === mesSeleccionadoKey.value)
  return datosPorIndice[idx >= 0 ? idx : 2]
})

function seleccionarMes(key: string) {
  mesSeleccionadoKey.value = key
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

const indiceMesActivo = computed(() => {
  const idx = mesesDisponibles.value.findIndex((m) => m.key === mesSeleccionadoKey.value)
  return idx >= 0 ? idx : 2
})

const diasDelMes = computed(() => {
  const info = mesActivoInfo.value
  if (!info) return 30
  const [anio, mes] = info.key.split('-').map(Number)
  return new Date(anio, mes + 1, 0).getDate()
})

// Series normalizadas (0..1) generadas de forma determinista para cada mes
const series = computed(() => {
  const n = diasDelMes.value
  const semilla = indiceMesActivo.value * 1.7 + 0.6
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
  const n = diasDelMes.value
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

// Etiquetas del eje X: 01, 07, 14, 21 y último día del mes
const etiquetasX = computed(() => {
  const n = diasDelMes.value
  const abrev = (mesActivoInfo.value?.nombre ?? '').slice(0, 3)
  return [1, 7, 14, 21, n].map((dia) => ({
    texto: `${String(dia).padStart(2, '0')} ${abrev}`,
    izquierda: ((MARGEN_X + ((dia - 1) / (n - 1)) * (ANCHO_GRAFICO - MARGEN_X * 2)) / ANCHO_GRAFICO) * 100,
  }))
})

// Punto activo (por defecto ~día 21, o el que esté bajo el cursor)
const indiceDefecto = computed(() => Math.min(20, diasDelMes.value - 1))
const indiceHover = ref<number | null>(null)
const indiceActivo = computed(() => indiceHover.value ?? indiceDefecto.value)
const puntoActivo = computed(() => puntos.value[indiceActivo.value])

const lienzoGrafico = ref<HTMLElement | null>(null)

function alMoverGrafico(evento: MouseEvent) {
  const el = lienzoGrafico.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const xSvg = ((evento.clientX - rect.left) / rect.width) * ANCHO_GRAFICO
  const n = diasDelMes.value
  const idx = Math.round(((xSvg - MARGEN_X) / (ANCHO_GRAFICO - MARGEN_X * 2)) * (n - 1))
  indiceHover.value = Math.min(n - 1, Math.max(0, idx))
}

function alSalirGrafico() {
  indiceHover.value = null
}

// Valores diarios para el tooltip (reparten el total del mes según la serie)
const tooltip = computed(() => {
  const i = indiceActivo.value
  const totalIng = aNumero(metricasActuales.value.ingresosProcesados)
  const totalRes = aNumero(metricasActuales.value.reservasConfirmadas)
  const sumaIng = series.value.ingresos.reduce((a, b) => a + b, 0)
  const sumaRes = series.value.reservas.reduce((a, b) => a + b, 0)
  const abrev = (mesActivoInfo.value?.nombre ?? '').slice(0, 3)
  return {
    fecha: `${String(i + 1).padStart(2, '0')} ${abrev}`,
    ingresos: `$${((totalIng * series.value.ingresos[i]) / sumaIng).toLocaleString('es-CL', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} M`,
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
  { aprobados: 16918, pendientes: 788, rechazados: 412, variacionAprobacion: '1,9%' },
  { aprobados: 17310, pendientes: 760, rechazados: 389, variacionAprobacion: '2,0%' },
  { aprobados: 17845, pendientes: 742, rechazados: 377, variacionAprobacion: '2,3%' },
]

const pagosActuales = computed(() => {
  const p = pagosPorIndice[indiceMesActivo.value]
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
    { codigo: 'SCL → CJC', detalle: 'Santiago — Calama', ocupacion: 90.8 },
    { codigo: 'SCL → PMC', detalle: 'Santiago — Puerto Montt', ocupacion: 88.1 },
    { codigo: 'SCL → ZCO', detalle: 'Santiago — Temuco', ocupacion: 85.2 },
    { codigo: 'SCL → ANF', detalle: 'Santiago — Antofagasta', ocupacion: 81.9 },
  ],
  [
    { codigo: 'SCL → CJC', detalle: 'Santiago — Calama', ocupacion: 91.6 },
    { codigo: 'SCL → PMC', detalle: 'Santiago — Puerto Montt', ocupacion: 89.0 },
    { codigo: 'SCL → ZCO', detalle: 'Santiago — Temuco', ocupacion: 86.0 },
    { codigo: 'SCL → ANF', detalle: 'Santiago — Antofagasta', ocupacion: 82.4 },
  ],
  [
    { codigo: 'SCL → CJC', detalle: 'Santiago — Calama', ocupacion: 92.4 },
    { codigo: 'SCL → PMC', detalle: 'Santiago — Puerto Montt', ocupacion: 89.8 },
    { codigo: 'SCL → ZCO', detalle: 'Santiago — Temuco', ocupacion: 86.7 },
    { codigo: 'SCL → ANF', detalle: 'Santiago — Antofagasta', ocupacion: 83.1 },
  ],
]

const rutasActuales = computed(() =>
  rutasPorIndice[indiceMesActivo.value].map((r, i) => ({
    ...r,
    posicion: String(i + 1).padStart(2, '0'),
    porcentaje: `${r.ocupacion.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
  })),
)

function verTodasLasRutas() {
  aviso.value = 'Abriendo listado completo de rutas por ocupación...'
}

function manejarNavegacion(seccion: string) {
  if (seccion === 'Reportes') return
  aviso.value = `Navegación a la sección "${seccion}" pendiente de integración.`
}

function manejarPerfil() {
  aviso.value = 'Menú de cuenta de Administrador.'
}

function irAHistorial() {
  // Si en el futuro creas la ruta /reportes/historial, puedes usar router.push('/reportes/historial')
  aviso.value = 'Abriendo vista de Historial de reportes...'
}

function abrirFiltros() {
  aviso.value = 'Mostrando opciones de filtrado de reportes...'
}
</script>

<template>
  <div class="pagina-panel-reportes">
    <HeaderReportes
      activo="Reportes"
      @navegar="manejarNavegacion"
      @perfil="manejarPerfil"
    />

    <main class="panel-reportes">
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

        <!-- Barra superior: Título + Hora actualización + Selector de 3 meses -->
        <div class="panel-top">
          <h1 class="panel-top__titulo">Reportes y estadísticas</h1>

          <div class="panel-top__controles">
            <span class="panel-top__actualizado">{{ horaActualizacion }}</span>

            <div class="selector-meses" role="group" aria-label="Seleccionar mes">
              <button
                v-for="mes in mesesDisponibles"
                :key="mes.key"
                type="button"
                class="selector-meses__btn"
                :class="{ 'selector-meses__btn--activo': mes.key === mesSeleccionadoKey }"
                @click="seleccionarMes(mes.key)"
              >
                {{ mes.nombre }}
              </button>
            </div>
          </div>
        </div>

        <!-- Fila de botones de acción alineados a la derecha -->
        <div class="panel-acciones">
          <button
            type="button"
            class="btn-primario"
            @click="irAHistorial"
          >
            Historial de reportes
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
              <span class="kpi-card__periodo">en el mes</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__etiqueta">Reservas confirmadas</span>
            <strong class="kpi-card__valor">{{ metricasActuales.reservasConfirmadas }}</strong>
            <div class="kpi-card__tendencia">
              <span class="kpi-card__positivo">↑ {{ metricasActuales.variacionReservas }}</span>
              <span class="kpi-card__periodo">en el mes</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__etiqueta">Ingresos procesados</span>
            <strong class="kpi-card__valor">{{ metricasActuales.ingresosProcesados }}</strong>
            <div class="kpi-card__tendencia">
              <span class="kpi-card__positivo">↑ {{ metricasActuales.variacionIngresos }}</span>
              <span class="kpi-card__periodo">en el mes</span>
            </div>
          </article>

          <article class="kpi-card">
            <span class="kpi-card__etiqueta">Ocupación promedio</span>
            <strong class="kpi-card__valor">{{ metricasActuales.ocupacionPromedio }}</strong>
            <div class="kpi-card__tendencia">
              <span class="kpi-card__positivo">↑ {{ metricasActuales.variacionOcupacion }}</span>
              <span class="kpi-card__periodo">en el mes</span>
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
              <p v-if="mesActivoInfo" class="resumen-card__subtitulo">
                {{ mesActivoInfo.nombre }} {{ mesActivoInfo.anio }} · comparación con {{ mesActivoInfo.mesAnterior }}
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
                aria-label="Gráfico de ingresos y reservas del mes"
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
              <p class="resumen-card__subtitulo">Transacciones del mes</p>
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
    </main>

    <FooterReportes />
  </div>
</template>

<style scoped>
.pagina-panel-reportes {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 100svh;
  background: #fafbfc;
  color: #111827;
  text-align: left;
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
}

.panel-reportes {
  flex: 1 0 auto;
  width: 100%;
  padding: 1.75rem 2.5rem 2.75rem;
  box-sizing: border-box;
}

.panel-reportes__contenido {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

.alerta-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.25rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
  border: 1px solid #bfdbfe;
  background: #eff6ff;
  color: #00378a;
  font-size: 0.875rem;
}

.alerta-info__cerrar {
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1.15rem;
  line-height: 1;
  cursor: pointer;
  padding: 0.15rem 0.35rem;
}

/* Cabecera superior */
.panel-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 1.15rem;
}

.panel-top__titulo {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 700;
  color: #111827;
  letter-spacing: -0.01em;
}

.panel-top__controles {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1.1rem;
}

.panel-top__actualizado {
  font-size: 0.8rem;
  color: #6b7280;
}

/* Selector tipo píldora de 3 meses */
.selector-meses {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 9999px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.selector-meses__btn {
  padding: 0.45rem 1.05rem;
  border: 0;
  border-radius: 9999px;
  background: transparent;
  color: #4b5563;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease;
}

.selector-meses__btn:hover:not(.selector-meses__btn--activo) {
  color: #111827;
}

.selector-meses__btn--activo {
  background: #005ce6;
  color: #ffffff;
  font-weight: 600;
}

/* Botones de acción */
.panel-acciones {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.btn-primario {
  padding: 0.55rem 1.35rem;
  border: 0;
  border-radius: 7px;
  background: #005ce6;
  color: #ffffff;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 150ms ease, transform 100ms ease;
}

.btn-primario:hover {
  background: #004bc0;
}

.btn-primario:active {
  transform: translateY(1px);
}

/* Grid de 4 KPIs */
.kpis-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
  margin-bottom: 1.35rem;
}

.kpi-card {
  display: flex;
  flex-direction: column;
  background: #ffffff;
  border: 1px solid #edf0f5;
  border-radius: 14px;
  padding: 1.45rem 1.65rem;
  box-shadow: 0 2px 6px rgba(16, 24, 40, 0.02);
}

.kpi-card__etiqueta {
  font-size: 0.84rem;
  font-weight: 400;
  color: #6b7280;
  margin-bottom: 0.55rem;
}

.kpi-card__valor {
  font-size: 1.85rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.15;
  letter-spacing: -0.02em;
  margin-bottom: 0.65rem;
}

.kpi-card__tendencia {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.78rem;
}

.kpi-card__positivo {
  color: #10b981;
  font-weight: 600;
}

.kpi-card__periodo {
  color: #9ca3af;
}

/* Tarjeta inferior de Ingresos y reservas */
.resumen-card {
  background: #ffffff;
  border: 1px solid #edf0f5;
  border-radius: 14px;
  padding: 1.5rem 1.65rem 1.75rem;
  box-shadow: 0 2px 6px rgba(16, 24, 40, 0.02);
}

.resumen-card__cabecera {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.1rem;
}

.resumen-card__titulo {
  margin: 0 0 0.25rem;
  font-size: 1rem;
  font-weight: 700;
  color: #111827;
}

.resumen-card__subtitulo {
  margin: 0;
  font-size: 0.78rem;
  color: #9ca3af;
}

.resumen-card__leyenda {
  display: flex;
  align-items: center;
  gap: 1rem;
  font-size: 0.78rem;
  color: #6b7280;
}

.leyenda-item {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.leyenda-punto {
  width: 8px;
  height: 8px;
  border-radius: 9999px;
}

.leyenda-punto--ingresos {
  background: #005ce6;
}

.leyenda-punto--reservas {
  background: #7c3aed;
}

.resumen-card__cifra-principal {
  font-size: 1.75rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.resumen-card__cifra-etiqueta {
  margin: 0.3rem 0 0;
  font-size: 0.78rem;
  color: #9ca3af;
}

.resumen-card--separada {
  margin-top: 1.35rem;
}

.resumen-card__cabecera--centrada {
  align-items: center;
}

/* Gráfico */
.grafico {
  margin-top: 0.5rem;
}

.grafico__lienzo {
  position: relative;
  width: 100%;
  cursor: crosshair;
}

.grafico__svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.grafico__linea {
  fill: none;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.grafico__linea--ingresos {
  stroke: #005ce6;
}

.grafico__linea--reservas {
  stroke: #7c3aed;
  stroke-width: 2;
  stroke-dasharray: 5 4;
}

.grafico__marcador {
  fill: #ffffff;
  stroke: #005ce6;
  stroke-width: 2.5;
}

.grafico__tooltip {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  padding: 0.5rem 0.7rem;
  background: #0f172a;
  color: #ffffff;
  border-radius: 8px;
  font-size: 0.72rem;
  pointer-events: none;
  white-space: nowrap;
  transform: translate(-50%, calc(-100% - 14px));
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2);
}

.grafico__tooltip span {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.grafico__ejes {
  position: relative;
  height: 1.4rem;
  margin-top: 0.6rem;
}

.grafico__eje-x {
  position: absolute;
  transform: translateX(-50%);
  font-size: 0.7rem;
  color: #9ca3af;
  white-space: nowrap;
}

/* Estado de pagos */
.pagos__total {
  font-size: 0.95rem;
  font-weight: 700;
  color: #0f172a;
}

.pagos__cuerpo {
  display: flex;
  align-items: center;
  gap: 3rem;
  padding: 1.25rem 0 1.5rem;
}

.pagos__porcentaje {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 130px;
}

.pagos__porcentaje-valor {
  font-size: 1.6rem;
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.pagos__porcentaje-etiqueta {
  margin-top: 0.15rem;
  font-size: 0.72rem;
  color: #9ca3af;
}

.pagos__lista {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.pagos__fila {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.76rem;
}

.pagos__fila-nombre {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: #4b5563;
}

.pagos__fila-cantidad {
  font-weight: 500;
  color: #111827;
}

.pagos__punto {
  width: 7px;
  height: 7px;
  border-radius: 9999px;
}

.pagos__punto--aprobados {
  background: #005ce6;
}

.pagos__punto--pendientes {
  background: #f59e0b;
}

.pagos__punto--rechazados {
  background: #ef4444;
}

.pagos__nota {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 1rem;
  background: #eff6ff;
  border-radius: 8px;
  font-size: 0.74rem;
  font-weight: 500;
  color: #00378a;
}

.pagos__nota-icono {
  flex-shrink: 0;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
  background: #005ce6;
  box-shadow: 0 0 0 3px rgba(0, 92, 230, 0.18);
}

/* Rutas con mayor ocupación */
.enlace-accion {
  padding: 0;
  border: 0;
  background: transparent;
  color: #005ce6;
  font-family: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
}

.enlace-accion:hover {
  text-decoration: underline;
}

.rutas {
  list-style: none;
  margin: 0;
  padding: 0;
}

.rutas__fila {
  display: grid;
  grid-template-columns: 2rem minmax(150px, 1.1fr) minmax(0, 2fr) 3.5rem;
  align-items: center;
  gap: 1rem;
  padding: 0.85rem 0;
  border-top: 1px solid #f1f3f5;
}

.rutas__posicion {
  font-size: 0.72rem;
  color: #9ca3af;
}

.rutas__info {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.rutas__codigo {
  font-size: 0.8rem;
  font-weight: 600;
  color: #111827;
}

.rutas__detalle {
  font-size: 0.7rem;
  color: #9ca3af;
}

.rutas__barra {
  height: 6px;
  background: #e8f0fe;
  border-radius: 9999px;
  overflow: hidden;
}

.rutas__barra-relleno {
  height: 100%;
  background: #005ce6;
  border-radius: 9999px;
  transition: width 300ms ease;
}

.rutas__porcentaje {
  text-align: right;
  font-size: 0.78rem;
  font-weight: 500;
  color: #111827;
}

@media (max-width: 768px) {
  .panel-reportes {
    padding: 1.25rem 1rem 2rem;
  }

  .kpis-grid {
    grid-template-columns: 1fr;
  }

  .panel-acciones {
    justify-content: stretch;
  }

  .btn-primario {
    flex: 1;
    text-align: center;
  }

  .pagos__cuerpo {
    flex-direction: column;
    align-items: stretch;
    gap: 1.25rem;
  }

  .rutas__fila {
    grid-template-columns: 1.75rem 1fr 3.5rem;
  }

  .rutas__barra {
    grid-column: 2 / -1;
    grid-row: 2;
  }
}
</style>