<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  calcularUltimos3Dias,
  obtenerResumenTresDias,
} from '../../services/reportes/panelReportesService'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'
import { fechaLocal } from '../../utils/reportes/fechas'
import type {
  DiaConsolidadoApi,
  ReporteResumenTresDiasResponse,
} from '../../types/reportes/panelReportes'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string }>()
const emit = defineEmits<{
  operacional: []
  comercial: []
  financiero: []
  fidelizacion: []
  filtros: []
}>()

const datos = ref<ReporteResumenTresDiasResponse | null>(null)
const cargando = ref(false)
const error = ref('')
const aviso = ref<string | null>(null)
const horaActualizacion = ref('')
const tokenCompartido = ref<string | undefined>()

let solicitud = 0

const tokenEfectivo = computed(() => {
  if (props.token) return props.token
  if (usuarioActual.value) {
    return usuarioActual.value.rol === 'ADMINISTRADOR' ? obtenerSesion()?.credencialAcceso : undefined
  }
  return tokenCompartido.value
})

const NOMBRES_DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const NOMBRES_MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function parsearIsoLocal(iso: string): Date | null {
  const partes = iso.split('-').map(Number)
  if (partes.length !== 3 || partes.some(Number.isNaN)) return null
  return new Date(partes[0], partes[1] - 1, partes[2])
}

function formatearFechaCorta(iso: string): string {
  const partes = iso.split('-')
  if (partes.length !== 3) return iso
  const mesIdx = Number(partes[1]) - 1
  return `${partes[2]} ${MESES_CORTOS[mesIdx] ?? partes[1]}`
}

function formatearFechaTabla(iso: string): string {
  const partes = iso.split('-')
  if (partes.length !== 3) return iso
  return `${partes[2]}/${partes[1]}/${partes[0]}`
}

function formatearTituloDia(iso: string, esHoy: boolean): string {
  const fecha = parsearIsoLocal(iso)
  if (!fecha) return esHoy ? `${iso} (Hoy)` : iso
  const texto = `${NOMBRES_DIAS[fecha.getDay()]} ${fecha.getDate()} de ${NOMBRES_MESES[fecha.getMonth()]}`
  return esHoy ? `${texto} (Hoy)` : texto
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

function badgeOtp(otp: number): string {
  if (otp >= 90) return 'op-badge--exito'
  if (otp >= 75) return 'op-badge--neutro'
  return 'op-badge--negativo'
}

function actualizarMarcaTiempo() {
  const ahora = new Date()
  const horas = String(ahora.getHours()).padStart(2, '0')
  const minutos = String(ahora.getMinutes()).padStart(2, '0')
  horaActualizacion.value = `Actualizado hoy, ${horas}:${minutos}`
}

async function sincronizarTokenCompartido() {
  tokenCompartido.value = await obtenerCredencial().catch(() => undefined)
}

const rangoSolicitado = computed(() => calcularUltimos3Dias())

const etiquetaRangoChip = computed(() => {
  const desde = datos.value?.desde ?? rangoSolicitado.value.desde
  const hasta = datos.value?.hasta ?? rangoSolicitado.value.hasta
  const anio = hasta.split('-')[0] ?? ''
  return `${formatearFechaCorta(desde)} - ${formatearFechaCorta(hasta)} ${anio}`
})

const subtituloDias = computed(() => {
  const lista = datos.value?.dias ?? []
  if (!lista.length) {
    return `Seguimiento y métricas consolidadas: ${etiquetaRangoChip.value}`
  }
  const fechas = lista.map((d) => parsearIsoLocal(d.fecha)).filter((f): f is Date => f !== null)
  if (!fechas.length) return `Seguimiento y métricas consolidadas: ${etiquetaRangoChip.value}`
  const ultimo = fechas[fechas.length - 1]
  const diasNums = fechas.map((f) => String(f.getDate()))
  const textoDias = diasNums.length > 1
    ? `${diasNums.slice(0, -1).join(', ')} y ${diasNums[diasNums.length - 1]}`
    : diasNums[0]
  return `Seguimiento y métricas consolidadas por día: ${textoDias} de ${NOMBRES_MESES[ultimo.getMonth()]} de ${ultimo.getFullYear()}`
})

async function consultar() {
  const id = ++solicitud
  error.value = ''
  cargando.value = true
  const { desde, hasta } = calcularUltimos3Dias()

  try {
    const respuesta = await obtenerResumenTresDias(desde, hasta, tokenEfectivo.value)
    if (id === solicitud) {
      datos.value = respuesta
      actualizarMarcaTiempo()
    }
  } catch (e) {
    if (id === solicitud) {
      datos.value = null
      error.value = e instanceof Error ? e.message : 'No se pudo consultar el resumen de los últimos 3 días.'
    }
  } finally {
    if (id === solicitud) cargando.value = false
  }
}

function exportarCsv() {
  if (!datos.value) return
  const filas = [
    ['Fecha', 'Vuelos', 'Ocupacion %', 'Pasajeros', 'Puntualidad OTP %', 'Retraso Promedio (min)', 'Ingresos Tarifas CLP', 'Servicios Extras CLP', 'Total Recaudado CLP'],
    ...datos.value.dias.map((d) => [
      formatearFechaTabla(d.fecha),
      String(d.vuelosTotales),
      `${d.ocupacionPct}`,
      String(d.pasajeros),
      `${d.puntualidadOtpPct}`,
      String(d.retrasoPromedioMin),
      String(d.ingresoTarifasClp),
      String(d.ingresosExtrasClp),
      String(d.ingresosClp),
    ]),
  ]
  const csv = filas.map((f) => f.map((c) => `"${c}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `resumen-general-${datos.value.desde}-${datos.value.hasta}.csv`
  enlace.click()
  URL.revokeObjectURL(url)
  aviso.value = `Reporte General (${datos.value.desde} al ${datos.value.hasta}) exportado en formato CSV.`
}

// --- Tarjetas Día a Día ---
const diasDetalle = computed(() => {
  const hoyIso = fechaLocal(new Date())
  return (datos.value?.dias ?? []).map((dia: DiaConsolidadoApi, idx: number) => {
    const esHoy = dia.fecha === hoyIso
    const partesVuelo: string[] = []
    if (dia.vuelosEnHora > 0) partesVuelo.push(`${formatearEntero(dia.vuelosEnHora)} en hora`)
    if (dia.vuelosRetrasados > 0) partesVuelo.push(`${formatearEntero(dia.vuelosRetrasados)} retraso${dia.vuelosRetrasados === 1 ? '' : 's'}`)
    if (typeof dia.vuelosEnCurso === 'number' && dia.vuelosEnCurso > 0) {
      partesVuelo.push(`${formatearEntero(dia.vuelosEnCurso)} en curso`)
    }
    return {
      ...dia,
      esHoy,
      numeroDia: idx + 1,
      titulo: formatearTituloDia(dia.fecha, esHoy),
      fechaCorta: esHoy ? 'Hoy' : formatearFechaCorta(dia.fecha),
      fechaTabla: esHoy ? `${formatearFechaTabla(dia.fecha)} (Hoy)` : formatearFechaTabla(dia.fecha),
      detalleVuelos: partesVuelo.length ? `(${partesVuelo.join(', ')})` : '',
    }
  })
})

// --- Gráficos comparativos SVG ---
const ANCHO_GRAF = 460
const ALTO_GRAF = 180
const PAD_IZQ_G = 46
const PAD_DER_G = 16
const PAD_SUP_G = 24
const PAD_INF_G = 26

const barrasIngresosPasajeros = computed(() => {
  const lista = diasDetalle.value
  const n = lista.length
  if (!n) return []

  const maxIng = Math.max(1, ...lista.map((d) => d.ingresosClp)) * 1.18
  const maxPas = Math.max(1, ...lista.map((d) => d.pasajeros)) * 1.18
  const anchoUtil = ANCHO_GRAF - PAD_IZQ_G - PAD_DER_G
  const altoUtil = ALTO_GRAF - PAD_SUP_G - PAD_INF_G
  const paso = anchoUtil / n
  const anchoBarra = Math.min(34, paso * 0.24)
  const separacion = 6
  const base = PAD_SUP_G + altoUtil

  return lista.map((d, i) => {
    const cx = PAD_IZQ_G + paso * i + paso / 2
    const altoIng = (Math.max(0, d.ingresosClp) / maxIng) * altoUtil
    const altoPas = (Math.max(0, d.pasajeros) / maxPas) * altoUtil
    return {
      fecha: d.fecha,
      etiqueta: d.fechaCorta,
      cx,
      xIng: cx - anchoBarra - separacion / 2,
      yIng: base - altoIng,
      altoIng,
      textoIng: formatearClpCompacto(d.ingresosClp),
      xPas: cx + separacion / 2,
      yPas: base - altoPas,
      altoPas,
      textoPas: formatearEntero(d.pasajeros),
      anchoBarra,
    }
  })
})

const maxIngresosEje = computed(() => {
  const lista = diasDetalle.value
  const max = Math.max(0, ...lista.map((d) => d.ingresosClp))
  return max > 0 ? max * 1.18 : 1
})

const barrasOtpRetraso = computed(() => {
  const lista = diasDetalle.value
  const n = lista.length
  if (!n) return []

  const maxRetraso = Math.max(20, ...lista.map((d) => d.retrasoPromedioMin * 1.25))
  const anchoUtil = ANCHO_GRAF - PAD_IZQ_G - PAD_DER_G
  const altoUtil = ALTO_GRAF - PAD_SUP_G - PAD_INF_G
  const paso = anchoUtil / n
  const anchoBarra = Math.min(34, paso * 0.24)
  const separacion = 6
  const base = PAD_SUP_G + altoUtil

  return lista.map((d, i) => {
    const cx = PAD_IZQ_G + paso * i + paso / 2
    const altoOtp = (Math.min(100, Math.max(0, d.puntualidadOtpPct)) / 100) * altoUtil
    const altoRet = (Math.max(0, d.retrasoPromedioMin) / maxRetraso) * altoUtil
    const xRet = cx + separacion / 2
    const yRet = base - altoRet
    return {
      fecha: d.fecha,
      etiqueta: d.fechaCorta,
      cx,
      xOtp: cx - anchoBarra - separacion / 2,
      yOtp: base - altoOtp,
      altoOtp,
      textoOtp: `${d.puntualidadOtpPct.toFixed(1)}%`,
      xRet,
      cxRet: xRet + anchoBarra / 2,
      yRet,
      altoRet,
      textoRet: `${Math.round(d.retrasoPromedioMin)} min`,
      anchoBarra,
    }
  })
})

const trazoRetraso = computed(() => {
  const pts = barrasOtpRetraso.value
  if (!pts.length) return ''
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.cxRet.toFixed(1)} ${p.yRet.toFixed(1)}`).join(' ')
})

// --- KPIs ---
const deltaIngresos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.ingresosTotalesClp, datos.value.kpis.deltaIngresosPct, 'clp')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaOcupacion = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.ocupacionPromedioPct, datos.value.kpis.deltaOcupacionPct, 'porcentaje')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaOtp = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.puntualidadOtpPct, datos.value.kpis.deltaPuntualidadOtpPct, 'porcentaje')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaPasajeros = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.pasajerosTransportados, datos.value.kpis.deltaPasajerosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)
const deltaVuelos = computed(() =>
  datos.value
    ? formatearDelta(datos.value.kpis.vuelosOperados, datos.value.kpis.deltaVuelosPct, 'entero')
    : { texto: 'Sin período previo', anterior: '', estado: 'neutro' as EstadoDelta },
)

const puntosSparkIngresos = computed(() =>
  construirSparkline((datos.value?.dias ?? []).map((d) => d.ingresosClp)),
)

watch(tokenEfectivo, () => {
  void consultar()
})

onMounted(async () => {
  actualizarMarcaTiempo()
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

        <section class="reporte-tarjeta op-reporte" aria-label="Reporte General de los últimos 3 días">
          <!-- Cabecera -->
          <header class="op-cabecera">
            <div>
              <h1 class="op-cabecera__titulo">Reporte General — Últimos 3 Días (Día a Día)</h1>
              <p class="db-subtitulo-cabecera">{{ subtituloDias }}</p>
            </div>

            <div class="op-controles">
              <span v-if="horaActualizacion" class="panel-top__actualizado">{{ horaActualizacion }}</span>

              <span class="db-rango-chip">{{ etiquetaRangoChip }}</span>

              <button type="button" class="btn-primario" @click="emit('filtros')">
                Filtrar reportes
              </button>

              <button type="button" class="db-btn-secundario" :disabled="!datos" @click="exportarCsv">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M4 15.5h12" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span>Exportar Reporte</span>
              </button>
            </div>
          </header>

          <!-- Accesos rápidos a los reportes detallados -->
          <nav class="db-accesos" aria-label="Reportes especializados">
            <button type="button" class="db-btn-secundario" @click="emit('operacional')">
              Reporte operacional
            </button>
            <button type="button" class="db-btn-secundario" @click="emit('comercial')">
              Reporte comercial
            </button>
            <button type="button" class="db-btn-secundario" @click="emit('financiero')">
              Reporte financiero
            </button>
            <button type="button" class="db-btn-secundario" @click="emit('fidelizacion')">
              Marketing y fidelización
            </button>
          </nav>

          <div v-if="cargando" class="reporte-estado" role="status" aria-live="polite">
            Consultando resumen de los últimos 3 días...
          </div>

          <template v-else-if="datos">
            <!-- 5 KPIs consolidados -->
            <section class="op-kpis" aria-label="Indicadores consolidados de 3 días">
              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Ingresos Totales (3 Días) (CLP)</span>
                <strong class="op-kpi__valor cm-kpi__valor">{{ formatearClp(datos.kpis.ingresosTotalesClp) }}</strong>
                <div class="op-kpi__pie cm-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaIngresos.anterior" class="op-kpi__sub">{{ deltaIngresos.anterior }}</span>
                    <span class="op-badge" :class="`op-badge--${deltaIngresos.estado}`">{{ deltaIngresos.texto }}</span>
                  </div>
                  <svg v-if="puntosSparkIngresos" class="op-spark" viewBox="0 0 60 22" fill="none" aria-hidden="true">
                    <polyline :points="puntosSparkIngresos" class="op-spark__verde" />
                  </svg>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Ocupación Promedio (Load Factor)</span>
                <strong class="op-kpi__valor">{{ datos.kpis.ocupacionPromedioPct.toFixed(1) }}%</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaOcupacion.anterior" class="op-kpi__sub">{{ deltaOcupacion.anterior }}</span>
                    <span class="op-badge" :class="`op-badge--${deltaOcupacion.estado}`">{{ deltaOcupacion.texto }}</span>
                  </div>
                  <div class="op-minibarra" aria-hidden="true">
                    <div
                      class="op-minibarra__relleno"
                      :style="{ width: `${Math.min(100, Math.max(0, datos.kpis.ocupacionPromedioPct))}%` }"
                    />
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Puntualidad General (OTP)</span>
                <strong class="op-kpi__valor">{{ datos.kpis.puntualidadOtpPct.toFixed(1) }}%</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaOtp.anterior" class="op-kpi__sub">{{ deltaOtp.anterior }}</span>
                    <span class="op-badge" :class="`op-badge--${deltaOtp.estado}`">{{ deltaOtp.texto }}</span>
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
                <span class="op-kpi__etiqueta">Pasajeros Transportados</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.pasajerosTransportados) }}</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaPasajeros.anterior" class="op-kpi__sub">{{ deltaPasajeros.anterior }}</span>
                    <span class="op-badge" :class="`op-badge--${deltaPasajeros.estado}`">{{ deltaPasajeros.texto }}</span>
                  </div>
                </div>
              </article>

              <article class="op-kpi">
                <span class="op-kpi__etiqueta">Vuelos Operados</span>
                <strong class="op-kpi__valor">{{ formatearEntero(datos.kpis.vuelosOperados) }}</strong>
                <div class="op-kpi__pie">
                  <div class="op-kpi__delta">
                    <span v-if="deltaVuelos.anterior" class="op-kpi__sub">{{ deltaVuelos.anterior }}</span>
                    <span class="op-badge" :class="`op-badge--${deltaVuelos.estado}`">{{ deltaVuelos.texto }}</span>
                  </div>
                </div>
              </article>
            </section>

            <!-- Desglose Día a Día -->
            <h2 class="db-seccion-titulo">Desglose Día a Día (Últimos 3 Días)</h2>

            <p v-if="diasDetalle.length === 0" class="op-estado-vacio">
              Sin registros para el período seleccionado
            </p>

            <section v-else class="db-dias" aria-label="Resumen por día">
              <article v-for="dia in diasDetalle" :key="dia.fecha" class="op-card">
                <div class="db-dia__cabecera">
                  <h3 class="db-dia__titulo">{{ dia.titulo }}</h3>
                  <span class="db-dia__num">Día {{ dia.numeroDia }}</span>
                </div>

                <strong class="db-dia__monto">{{ formatearClp(dia.ingresosClp) }}</strong>
                <span class="db-dia__sub">
                  {{ dia.esHoy ? 'Ingresos en curso / Hoy' : 'Ingresos del día' }}
                </span>

                <p class="db-dia__resumen">
                  {{ formatearEntero(dia.pasajeros) }} Pasajeros · {{ dia.ocupacionPct.toFixed(1) }}% Ocupación
                </p>

                <ul class="db-dia__detalles">
                  <li>
                    <strong>Vuelos:</strong> {{ formatearEntero(dia.vuelosTotales) }} {{ dia.detalleVuelos }}
                  </li>
                  <li>
                    <strong>Puntualidad OTP:</strong>
                    <span class="op-badge" :class="badgeOtp(dia.puntualidadOtpPct)">
                      {{ dia.puntualidadOtpPct.toFixed(1) }}%
                    </span>
                  </li>
                  <li>
                    <strong>Ingresos Extras:</strong> {{ formatearClp(dia.ingresosExtrasClp) }}
                  </li>
                  <li>
                    <strong>Pagos confirmados:</strong> {{ formatearEntero(dia.transaccionesExitosas) }} transacciones exitosas
                  </li>
                </ul>

                <p v-if="dia.observacion" class="db-dia__nota">{{ dia.observacion }}</p>
              </article>
            </section>

            <!-- 2 Comparativas diarias -->
            <div class="db-grid-comparativa">
              <section class="op-card" aria-labelledby="titulo-comp-ingresos">
                <div class="op-card__cabecera">
                  <h2 id="titulo-comp-ingresos" class="op-card__titulo">
                    Comparativa Diaria (Ingresos y Pasajeros)
                  </h2>

                  <div class="resumen-card__leyenda">
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--otp" />
                      Ingresos del Día
                    </span>
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--retraso" />
                      Pasajeros Transportados
                    </span>
                  </div>
                </div>

                <p v-if="barrasIngresosPasajeros.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <svg
                  v-else
                  :viewBox="`0 0 ${ANCHO_GRAF} ${ALTO_GRAF}`"
                  class="grafico__svg"
                  role="img"
                  aria-label="Comparativa diaria de ingresos y pasajeros"
                >
                  <g v-for="pct in [0, 25, 50, 75, 100]" :key="pct">
                    <line
                      :x1="PAD_IZQ_G"
                      :x2="ANCHO_GRAF - PAD_DER_G"
                      :y1="PAD_SUP_G + (1 - pct / 100) * (ALTO_GRAF - PAD_SUP_G - PAD_INF_G)"
                      :y2="PAD_SUP_G + (1 - pct / 100) * (ALTO_GRAF - PAD_SUP_G - PAD_INF_G)"
                      class="op-gridline"
                    />
                    <text
                      :x="PAD_IZQ_G - 6"
                      :y="PAD_SUP_G + (1 - pct / 100) * (ALTO_GRAF - PAD_SUP_G - PAD_INF_G) + 3"
                      class="op-ejey op-ejey--izq"
                    >
                      {{ formatearClpCompacto((pct / 100) * maxIngresosEje) }}
                    </text>
                  </g>

                  <g v-for="bar in barrasIngresosPasajeros" :key="bar.fecha">
                    <rect
                      :x="bar.xIng"
                      :y="bar.yIng"
                      :width="bar.anchoBarra"
                      :height="bar.altoIng"
                      rx="3"
                      class="fn-bar-confirmado"
                    />
                    <text :x="bar.xIng + bar.anchoBarra / 2" :y="bar.yIng - 5" class="db-bar-label">
                      {{ bar.textoIng }}
                    </text>

                    <rect
                      :x="bar.xPas"
                      :y="bar.yPas"
                      :width="bar.anchoBarra"
                      :height="bar.altoPas"
                      rx="3"
                      class="op-barra-retraso"
                    />
                    <text :x="bar.xPas + bar.anchoBarra / 2" :y="bar.yPas - 5" class="db-bar-label">
                      {{ bar.textoPas }}
                    </text>

                    <text :x="bar.cx" :y="ALTO_GRAF - 6" class="db-ejex-svg">
                      {{ bar.etiqueta }}
                    </text>
                  </g>
                </svg>
              </section>

              <section class="op-card" aria-labelledby="titulo-comp-otp">
                <div class="op-card__cabecera">
                  <h2 id="titulo-comp-otp" class="op-card__titulo">
                    Comparativa Diaria (Puntualidad OTP y Retrasos)
                  </h2>

                  <div class="resumen-card__leyenda">
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--otp" />
                      Puntualidad OTP (%)
                    </span>
                    <span class="leyenda-item">
                      <span class="leyenda-punto op-dot--retrasado" />
                      Retraso Promedio (min)
                    </span>
                  </div>
                </div>

                <p v-if="barrasOtpRetraso.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>

                <svg
                  v-else
                  :viewBox="`0 0 ${ANCHO_GRAF} ${ALTO_GRAF}`"
                  class="grafico__svg"
                  role="img"
                  aria-label="Comparativa diaria de puntualidad OTP y retraso promedio"
                >
                  <g v-for="pct in [0, 25, 50, 75, 100]" :key="pct">
                    <line
                      :x1="PAD_IZQ_G"
                      :x2="ANCHO_GRAF - PAD_DER_G"
                      :y1="PAD_SUP_G + (1 - pct / 100) * (ALTO_GRAF - PAD_SUP_G - PAD_INF_G)"
                      :y2="PAD_SUP_G + (1 - pct / 100) * (ALTO_GRAF - PAD_SUP_G - PAD_INF_G)"
                      class="op-gridline"
                    />
                    <text
                      :x="PAD_IZQ_G - 6"
                      :y="PAD_SUP_G + (1 - pct / 100) * (ALTO_GRAF - PAD_SUP_G - PAD_INF_G) + 3"
                      class="op-ejey op-ejey--izq"
                    >
                      {{ pct }}%
                    </text>
                  </g>

                  <g v-for="bar in barrasOtpRetraso" :key="bar.fecha">
                    <rect
                      :x="bar.xOtp"
                      :y="bar.yOtp"
                      :width="bar.anchoBarra"
                      :height="bar.altoOtp"
                      rx="3"
                      class="fn-bar-confirmado"
                    />
                    <text :x="bar.xOtp + bar.anchoBarra / 2" :y="bar.yOtp - 5" class="db-bar-label">
                      {{ bar.textoOtp }}
                    </text>

                    <rect
                      :x="bar.xRet"
                      :y="PAD_SUP_G"
                      :width="bar.anchoBarra"
                      :height="ALTO_GRAF - PAD_SUP_G - PAD_INF_G"
                      rx="3"
                      class="fn-bar-pendiente"
                    />

                    <text :x="bar.cx" :y="ALTO_GRAF - 6" class="db-ejex-svg">
                      {{ bar.etiqueta }}
                    </text>
                  </g>

                  <path v-if="trazoRetraso" :d="trazoRetraso" class="db-linea-retraso" />

                  <g v-for="bar in barrasOtpRetraso" :key="`pt-${bar.fecha}`">
                    <circle :cx="bar.cxRet" :cy="bar.yRet" r="3.5" class="db-punto-retraso" />
                    <text :x="bar.cxRet" :y="bar.yRet - 7" class="db-bar-label">
                      {{ bar.textoRet }}
                    </text>
                  </g>
                </svg>
              </section>
            </div>

            <!-- Tabla inferior: Detalle Diario Consolidado -->
            <section class="op-card" aria-labelledby="titulo-detalle-consolidado">
              <h2 id="titulo-detalle-consolidado" class="op-card__titulo op-card__titulo--espacio">
                Detalle Diario Consolidado
              </h2>

              <p v-if="diasDetalle.length === 0" class="op-estado-vacio">
                Sin registros para el período seleccionado
              </p>

              <div v-else class="tabla-rutas__contenedor">
                <table class="tabla-rutas op-tabla-rutas">
                  <thead>
                    <tr class="tabla-rutas__encabezado">
                      <th scope="col" class="tabla-rutas__th">Fecha</th>
                      <th scope="col" class="tabla-rutas__th">Vuelos</th>
                      <th scope="col" class="tabla-rutas__th">Ocupación %</th>
                      <th scope="col" class="tabla-rutas__th">Pasajeros</th>
                      <th scope="col" class="tabla-rutas__th">Puntualidad (OTP)</th>
                      <th scope="col" class="tabla-rutas__th">Retraso Promedio</th>
                      <th scope="col" class="tabla-rutas__th">Ingresos Tarifas (CLP)</th>
                      <th scope="col" class="tabla-rutas__th">Servicios Extras (CLP)</th>
                      <th scope="col" class="tabla-rutas__th">Total Recaudado (CLP)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="dia in diasDetalle" :key="dia.fecha" class="tabla-rutas__fila">
                      <td class="tabla-rutas__td op-celda-fuerte">{{ dia.fechaTabla }}</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearEntero(dia.vuelosTotales) }} vuelos</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ dia.ocupacionPct.toFixed(1) }}%</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearEntero(dia.pasajeros) }}</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ dia.puntualidadOtpPct.toFixed(1) }}%</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ Math.round(dia.retrasoPromedioMin) }} min</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearClp(dia.ingresoTarifasClp) }}</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num">{{ formatearClp(dia.ingresosExtrasClp) }}</td>
                      <td class="tabla-rutas__td tabla-rutas__td--num op-celda-fuerte">{{ formatearClp(dia.ingresosClp) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </template>

          <div v-else class="reporte-estado">
            Sin datos consolidados para mostrar.
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
