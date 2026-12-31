<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  obtenerReporteOperacional,
  obtenerRutasActivas,
  OPCIONES_CLASE,
} from '../../services/reportes/reporteOperacionalService'
import {
  obtenerPacksActivos,
  obtenerReporteComercial,
} from '../../services/reportes/reporteComercialService'
import {
  obtenerReporteFinanciero,
  OPCIONES_ESTADO_PAGO,
} from '../../services/reportes/reporteFinancieroService'
import {
  obtenerPromocionesActivas,
  obtenerReporteFidelizacion,
  OPCIONES_NIVEL_SOCIO,
} from '../../services/reportes/reporteFidelizacionService'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'
import { fechaLocal } from '../../utils/reportes/fechas'
import type {
  ClaseCabinaOperacional,
  ReporteOperacionalResponse,
  RutaCatalogoApi,
} from '../../types/reportes/reporteOperacional'
import type {
  PackTarifarioCatalogoApi,
  ReporteComercialResponse,
} from '../../types/reportes/reporteComercial'
import type {
  EstadoPagoFiltro,
  ReporteFinancieroResponse,
} from '../../types/reportes/reporteFinanciero'
import type {
  NivelSocioFiltro,
  PromocionCatalogoApi,
  ReporteFidelizacionResponse,
} from '../../types/reportes/reporteFidelizacion'
import '../../styles/reportes.css'

const props = defineProps<{ token?: string; destinoRegreso?: string }>()
const emit = defineEmits<{
  regresar: []
  abrir: [destino: 'operacional' | 'comercial' | 'financiero' | 'fidelizacion']
}>()

type TipoReporteFiltro = 'operacional' | 'comercial' | 'financiero' | 'fidelizacion'
type PresetTemporal = 'hoy' | '7d' | '30d' | 'mes' | 'trimestre' | 'personalizado'
type FormatoSalida = 'WEB' | 'PDF' | 'CSV'

const tipoReporte = ref<TipoReporteFiltro>('operacional')
const presetTemporal = ref<PresetTemporal>('30d')
const formatoSalida = ref<FormatoSalida>('WEB')

function rangoDesdePreset(preset: PresetTemporal): { inicio: string; fin: string } {
  const hoy = new Date()
  const finDate = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const inicioDate = new Date(finDate)
  if (preset === '7d') inicioDate.setDate(finDate.getDate() - 6)
  else if (preset === '30d') inicioDate.setDate(finDate.getDate() - 29)
  else if (preset === 'mes') inicioDate.setDate(1)
  else if (preset === 'trimestre') inicioDate.setDate(finDate.getDate() - 89)
  return { inicio: fechaLocal(inicioDate), fin: fechaLocal(finDate) }
}

const inicial = rangoDesdePreset('30d')
const fechaInicio = ref(inicial.inicio)
const fechaFin = ref(inicial.fin)
const rutaId = ref<number | ''>('')
const claseCabina = ref<ClaseCabinaOperacional>('')
const packTarifarioId = ref<number | ''>('')
const pasarela = ref('')
const estadoPago = ref<EstadoPagoFiltro>('')
const nivelSocio = ref<NivelSocioFiltro>('')
const promocionId = ref<number | ''>('')

const rutas = ref<RutaCatalogoApi[]>([])
const packs = ref<PackTarifarioCatalogoApi[]>([])
const promociones = ref<PromocionCatalogoApi[]>([])

const datosOperacional = ref<ReporteOperacionalResponse | null>(null)
const datosComercial = ref<ReporteComercialResponse | null>(null)
const datosFinanciero = ref<ReporteFinancieroResponse | null>(null)
const datosFidelizacion = ref<ReporteFidelizacionResponse | null>(null)

const cargando = ref(false)
const error = ref('')
const aviso = ref<string | null>(null)
const tokenCompartido = ref<string | undefined>()
let solicitud = 0

const tokenEfectivo = computed(() => {
  if (props.token) return props.token
  if (usuarioActual.value) {
    return usuarioActual.value.rol === 'ADMINISTRADOR' ? obtenerSesion()?.credencialAcceso : undefined
  }
  return tokenCompartido.value
})

function formatearEntero(valor: number): string {
  return new Intl.NumberFormat('es-CL').format(Math.round(valor))
}

function formatearClp(valor: number): string {
  return `$${formatearEntero(valor)}`
}

function aplicarPreset(preset: PresetTemporal) {
  presetTemporal.value = preset
  const { inicio, fin } = rangoDesdePreset(preset)
  fechaInicio.value = inicio
  fechaFin.value = fin
}

function restablecerFiltros() {
  aplicarPreset('30d')
  rutaId.value = ''
  claseCabina.value = ''
  packTarifarioId.value = ''
  pasarela.value = ''
  estadoPago.value = ''
  nivelSocio.value = ''
  promocionId.value = ''
  formatoSalida.value = 'WEB'
  void consultar()
}

interface ChipFiltro {
  clave: string
  texto: string
  limpiar?: () => void
}

const filtrosActivos = computed<ChipFiltro[]>(() => {
  const chips: ChipFiltro[] = [
    { clave: 'rango', texto: `${fechaInicio.value} — ${fechaFin.value}` },
  ]
  if (typeof rutaId.value === 'number' && (tipoReporte.value === 'operacional' || tipoReporte.value === 'comercial')) {
    const r = rutas.value.find((item) => item.id === rutaId.value)
    chips.push({
      clave: 'ruta',
      texto: r ? `Ruta: ${r.origenCodigoIata} → ${r.destinoCodigoIata}` : `Ruta #${rutaId.value}`,
      limpiar: () => { rutaId.value = ''; void consultar() },
    })
  }
  if (claseCabina.value && tipoReporte.value === 'operacional') {
    chips.push({ clave: 'cabina', texto: `Cabina: ${claseCabina.value}`, limpiar: () => { claseCabina.value = ''; void consultar() } })
  }
  if (typeof packTarifarioId.value === 'number' && tipoReporte.value === 'comercial') {
    const p = packs.value.find((item) => item.id === packTarifarioId.value)
    chips.push({
      clave: 'pack',
      texto: p ? `Pack: ${p.nombre}` : `Pack #${packTarifarioId.value}`,
      limpiar: () => { packTarifarioId.value = ''; void consultar() },
    })
  }
  if (pasarela.value && tipoReporte.value === 'financiero') {
    chips.push({ clave: 'pasarela', texto: `Pasarela: ${pasarela.value}`, limpiar: () => { pasarela.value = ''; void consultar() } })
  }
  if (estadoPago.value && tipoReporte.value === 'financiero') {
    chips.push({ clave: 'pago', texto: `Pago: ${estadoPago.value}`, limpiar: () => { estadoPago.value = ''; void consultar() } })
  }
  if (nivelSocio.value && tipoReporte.value === 'fidelizacion') {
    chips.push({ clave: 'nivel', texto: `Nivel: ${nivelSocio.value}`, limpiar: () => { nivelSocio.value = ''; void consultar() } })
  }
  if (typeof promocionId.value === 'number' && tipoReporte.value === 'fidelizacion') {
    const pr = promociones.value.find((item) => item.id === promocionId.value)
    chips.push({
      clave: 'promo',
      texto: pr ? `Promo: ${pr.codigo}` : `Promo #${promocionId.value}`,
      limpiar: () => { promocionId.value = ''; void consultar() },
    })
  }
  return chips
})

const resumenNumerico = computed(() => {
  if (tipoReporte.value === 'operacional' && datosOperacional.value) {
    const k = datosOperacional.value.kpis
    return [
      { etiqueta: 'Puntualidad OTP', valor: `${k.puntualidadOtpPct.toFixed(1)}%` },
      { etiqueta: 'Ocupación', valor: `${k.ocupacionPct.toFixed(1)}%` },
      { etiqueta: 'Vuelos', valor: formatearEntero(k.vuelosOperados) },
      { etiqueta: 'Pasajeros', valor: formatearEntero(k.pasajerosTransportados) },
    ]
  }
  if (tipoReporte.value === 'comercial' && datosComercial.value) {
    const k = datosComercial.value.kpis
    return [
      { etiqueta: 'Ingresos (CLP)', valor: formatearClp(k.ingresosTotalesClp) },
      { etiqueta: 'Boletos', valor: formatearEntero(k.boletosVendidos) },
      { etiqueta: 'Ticket Promedio', valor: formatearClp(k.ticketPromedioClp) },
      { etiqueta: 'Ocupación', valor: `${k.ocupacionComercialPct.toFixed(1)}%` },
    ]
  }
  if (tipoReporte.value === 'financiero' && datosFinanciero.value) {
    const k = datosFinanciero.value.kpis
    return [
      { etiqueta: 'Recaudado (CLP)', valor: formatearClp(k.recaudacionConfirmadaClp) },
      { etiqueta: 'Pagos', valor: formatearEntero(k.pagosProcesados) },
      { etiqueta: 'Tasa de Éxito', valor: `${k.tasaExitoPagoPct.toFixed(1)}%` },
      { etiqueta: 'Expiradas', valor: formatearEntero(k.reservasExpiradas) },
    ]
  }
  if (tipoReporte.value === 'fidelizacion' && datosFidelizacion.value) {
    const k = datosFidelizacion.value.kpis
    return [
      { etiqueta: 'Nuevos Socios', valor: formatearEntero(k.nuevosSocios) },
      { etiqueta: 'Socios Activos', valor: formatearEntero(k.sociosActivosTotales) },
      { etiqueta: 'Millas Acumuladas', valor: formatearEntero(k.millasAcumuladas) },
      { etiqueta: 'Cupones Usados', valor: formatearEntero(k.cuponesPromocionalesUsados) },
    ]
  }
  return []
})

interface TablaPreview {
  columnas: string[]
  filas: string[][]
}

const previewTabla = computed<TablaPreview>(() => {
  if (tipoReporte.value === 'operacional' && datosOperacional.value) {
    return {
      columnas: ['Ruta', 'Vuelos', 'Ocupación', 'OTP'],
      filas: datosOperacional.value.rendimientoPorRuta.map((r) => [
        r.rutaIata,
        formatearEntero(r.vuelos),
        `${r.ocupacionPct.toFixed(1)}%`,
        `${r.puntualidadOtpPct.toFixed(1)}%`,
      ]),
    }
  }
  if (tipoReporte.value === 'comercial' && datosComercial.value) {
    return {
      columnas: ['Ruta', 'Boletos', 'Ocupación', 'Total Recaudado'],
      filas: datosComercial.value.rutasRentables.map((r) => [
        r.rutaIata,
        formatearEntero(r.boletosVendidos),
        `${r.ocupacionPct.toFixed(1)}%`,
        formatearClp(r.totalRecaudadoClp),
      ]),
    }
  }
  if (tipoReporte.value === 'financiero' && datosFinanciero.value) {
    return {
      columnas: ['Orden Flow', 'Reserva', 'Monto', 'Estado'],
      filas: datosFinanciero.value.conciliacionTransacciones.slice(0, 8).map((t) => [
        t.ordenFlow,
        t.codigoReserva,
        formatearClp(t.montoClp),
        t.estado,
      ]),
    }
  }
  if (tipoReporte.value === 'fidelizacion' && datosFidelizacion.value) {
    return {
      columnas: ['Código', 'Usos', 'Descontado', 'Ingreso Generado'],
      filas: datosFidelizacion.value.efectividadPromociones.map((p) => [
        p.codigo,
        formatearEntero(p.usosActuales),
        formatearClp(p.totalDescontadoClp),
        formatearClp(p.ingresoGeneradoClp),
      ]),
    }
  }
  return { columnas: [], filas: [] }
})

async function sincronizarTokenCompartido() {
  tokenCompartido.value = await obtenerCredencial().catch(() => undefined)
}

async function cargarCatalogos() {
  const [resRutas, resPacks, resPromos] = await Promise.allSettled([
    obtenerRutasActivas(tokenEfectivo.value),
    obtenerPacksActivos(tokenEfectivo.value),
    obtenerPromocionesActivas(tokenEfectivo.value),
  ])
  rutas.value = resRutas.status === 'fulfilled' ? resRutas.value : []
  packs.value = resPacks.status === 'fulfilled' ? resPacks.value : []
  promociones.value = resPromos.status === 'fulfilled' ? resPromos.value : []
}

function exportarPreviewCsv() {
  const { columnas, filas } = previewTabla.value
  if (!columnas.length) return
  const lineas = [columnas, ...filas]
  const csv = lineas.map((f) => f.map((c) => `"${c}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `reporte-${tipoReporte.value}-${fechaInicio.value}-${fechaFin.value}.csv`
  enlace.click()
  URL.revokeObjectURL(url)
  aviso.value = `Reporte (${fechaInicio.value} al ${fechaFin.value}) exportado en CSV.`
}

async function consultar() {
  const id = ++solicitud
  error.value = ''
  cargando.value = true

  datosOperacional.value = null
  datosComercial.value = null
  datosFinanciero.value = null
  datosFidelizacion.value = null

  try {
    if (tipoReporte.value === 'operacional') {
      const resp = await obtenerReporteOperacional(
        {
          periodo: '30d',
          desde: fechaInicio.value,
          hasta: fechaFin.value,
          ...(typeof rutaId.value === 'number' ? { rutaId: rutaId.value } : {}),
          ...(claseCabina.value ? { claseCabina: claseCabina.value } : {}),
        },
        tokenEfectivo.value,
      )
      if (id === solicitud) datosOperacional.value = resp
    } else if (tipoReporte.value === 'comercial') {
      const resp = await obtenerReporteComercial(
        {
          periodo: '30d',
          desde: fechaInicio.value,
          hasta: fechaFin.value,
          ...(typeof rutaId.value === 'number' ? { rutaId: rutaId.value } : {}),
          ...(typeof packTarifarioId.value === 'number' ? { packTarifarioId: packTarifarioId.value } : {}),
        },
        tokenEfectivo.value,
      )
      if (id === solicitud) datosComercial.value = resp
    } else if (tipoReporte.value === 'financiero') {
      const resp = await obtenerReporteFinanciero(
        {
          periodo: '30d',
          desde: fechaInicio.value,
          hasta: fechaFin.value,
          ...(pasarela.value ? { pasarela: pasarela.value } : {}),
          ...(estadoPago.value ? { estadoPago: estadoPago.value } : {}),
        },
        tokenEfectivo.value,
      )
      if (id === solicitud) datosFinanciero.value = resp
    } else if (tipoReporte.value === 'fidelizacion') {
      const resp = await obtenerReporteFidelizacion(
        {
          periodo: '30d',
          desde: fechaInicio.value,
          hasta: fechaFin.value,
          ...(nivelSocio.value ? { nivelSocio: nivelSocio.value } : {}),
          ...(typeof promocionId.value === 'number' ? { promocionId: promocionId.value } : {}),
        },
        tokenEfectivo.value,
      )
      if (id === solicitud) datosFidelizacion.value = resp
    }

    if (id === solicitud) {
      if (formatoSalida.value === 'CSV') exportarPreviewCsv()
      else if (formatoSalida.value === 'PDF') window.print()
    }
  } catch (e) {
    if (id === solicitud) error.value = e instanceof Error ? e.message : 'Error de consulta'
  } finally {
    if (id === solicitud) cargando.value = false
  }
}

function regresar() {
  emit('regresar')
  if (props.destinoRegreso) window.location.assign(props.destinoRegreso)
}

watch(tipoReporte, () => {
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
          <button type="button" class="boton-volver" @click="regresar">
            <span aria-hidden="true">&lt;</span>
            <span>Volver al panel</span>
          </button>
        </div>

        <div v-if="aviso" class="alerta-info" role="status" aria-live="polite">
          <span>{{ aviso }}</span>
          <button type="button" class="alerta-info__cerrar" aria-label="Cerrar notificación" @click="aviso = null">
            ×
          </button>
        </div>

        <div v-if="error" class="alerta-reportes alerta-reportes--error" role="alert">
          <span>{{ error }}</span>
          <button type="button" class="alerta-reportes__reintentar" @click="consultar()">
            Reintentar
          </button>
        </div>

        <section class="reporte-tarjeta op-reporte" aria-label="Filtros Avanzados de Reportes">
          <header class="op-cabecera">
            <div>
              <h1 class="op-cabecera__titulo">Filtros Avanzados de Reportes</h1>
              <p class="db-subtitulo-cabecera">
                Configura, segmenta y exporta los 4 reportes de BanduAirlines
              </p>
            </div>
          </header>

          <div class="fa-grid">
            <!-- Columna izquierda: Filtros de configuración -->
            <form class="op-card fa-columna" @submit.prevent="consultar()">
              <h2 class="op-card__titulo">Filtros de Configuración</h2>

              <p class="fa-grupo-titulo">Tipo de reporte</p>
              <label class="fa-campo">
                <span class="sr-only">Tipo de reporte</span>
                <select v-model="tipoReporte" :disabled="cargando">
                  <option value="operacional">1. Reporte Operacional</option>
                  <option value="comercial">2. Reporte Comercial y de Ventas</option>
                  <option value="financiero">3. Reporte Financiero y de Pagos</option>
                  <option value="fidelizacion">4. Marketing y Fidelización</option>
                </select>
              </label>

              <p class="fa-grupo-titulo">Rango temporal</p>
              <div class="fa-campos-2">
                <label class="fa-campo">
                  Desde
                  <input v-model="fechaInicio" type="date" required @change="presetTemporal = 'personalizado'" />
                </label>
                <label class="fa-campo">
                  Hasta
                  <input v-model="fechaFin" type="date" required @change="presetTemporal = 'personalizado'" />
                </label>
              </div>
              <div class="fa-presets" role="group" aria-label="Rangos rápidos">
                <button
                  v-for="p in [
                    { k: 'hoy' as const, l: 'Hoy' },
                    { k: '7d' as const, l: 'Últimos 7 días' },
                    { k: '30d' as const, l: 'Últimos 30 días' },
                    { k: 'mes' as const, l: 'Este Mes' },
                    { k: 'trimestre' as const, l: 'Trimestre' },
                  ]"
                  :key="p.k"
                  type="button"
                  class="fa-preset"
                  :class="{ 'fa-preset--activo': presetTemporal === p.k }"
                  @click="aplicarPreset(p.k)"
                >
                  {{ p.l }}
                </button>
              </div>

              <template v-if="tipoReporte === 'operacional' || tipoReporte === 'comercial'">
                <p class="fa-grupo-titulo">Rutas, cabina y tarifas</p>
                <label class="fa-campo">
                  Ruta
                  <select v-model="rutaId" :disabled="cargando">
                    <option value="">Todas las rutas activas</option>
                    <option v-for="r in rutas" :key="r.id" :value="r.id">
                      {{ r.origenCodigoIata }} → {{ r.destinoCodigoIata }} ({{ r.origenCiudad }} → {{ r.destinoCiudad }})
                    </option>
                  </select>
                </label>
                <label v-if="tipoReporte === 'operacional'" class="fa-campo">
                  Cabina
                  <select v-model="claseCabina" :disabled="cargando">
                    <option v-for="c in OPCIONES_CLASE" :key="c.valor" :value="c.valor">
                      {{ c.etiqueta }}
                    </option>
                  </select>
                </label>
                <label v-if="tipoReporte === 'comercial'" class="fa-campo">
                  Pack tarifario
                  <select v-model="packTarifarioId" :disabled="cargando">
                    <option value="">Todos los packs</option>
                    <option v-for="p in packs" :key="p.id" :value="p.id">
                      {{ p.nombre }}
                    </option>
                  </select>
                </label>
              </template>

              <template v-if="tipoReporte === 'financiero'">
                <p class="fa-grupo-titulo">Pagos y conciliación</p>
                <div class="fa-campos-2">
                  <label class="fa-campo">
                    Pasarela
                    <select v-model="pasarela" :disabled="cargando">
                      <option value="">Todas</option>
                      <option value="FLOW">Flow</option>
                    </select>
                  </label>
                  <label class="fa-campo">
                    Estado de pago
                    <select v-model="estadoPago" :disabled="cargando">
                      <option v-for="op in OPCIONES_ESTADO_PAGO" :key="op.valor" :value="op.valor">
                        {{ op.etiqueta }}
                      </option>
                    </select>
                  </label>
                </div>
              </template>

              <template v-if="tipoReporte === 'fidelizacion'">
                <p class="fa-grupo-titulo">Fidelización y promociones</p>
                <div class="fa-campos-2">
                  <label class="fa-campo">
                    Nivel de socio
                    <select v-model="nivelSocio" :disabled="cargando">
                      <option v-for="op in OPCIONES_NIVEL_SOCIO" :key="op.valor" :value="op.valor">
                        {{ op.etiqueta }}
                      </option>
                    </select>
                  </label>
                  <label class="fa-campo">
                    Promoción
                    <select v-model="promocionId" :disabled="cargando">
                      <option value="">Todas</option>
                      <option v-for="p in promociones" :key="p.id" :value="p.id">
                        {{ p.codigo }}
                      </option>
                    </select>
                  </label>
                </div>
              </template>

              <p class="fa-grupo-titulo">Formato de salida</p>
              <div class="fa-formatos" role="group" aria-label="Formato de salida">
                <button
                  type="button"
                  class="fa-formato"
                  :class="{ 'fa-formato--activo': formatoSalida === 'WEB' }"
                  @click="formatoSalida = 'WEB'"
                >
                  Visualizar en Web
                </button>
                <button
                  type="button"
                  class="fa-formato"
                  :class="{ 'fa-formato--activo': formatoSalida === 'PDF' }"
                  @click="formatoSalida = 'PDF'"
                >
                  Imprimir / PDF
                </button>
                <button
                  type="button"
                  class="fa-formato"
                  :class="{ 'fa-formato--activo': formatoSalida === 'CSV' }"
                  @click="formatoSalida = 'CSV'"
                >
                  CSV
                </button>
              </div>

              <div class="fa-acciones">
                <button type="submit" class="btn-primario" :disabled="cargando">
                  {{ cargando ? 'Consultando...' : 'Generar Reporte' }}
                </button>
                <button type="button" class="db-btn-secundario" :disabled="cargando" @click="restablecerFiltros">
                  Restablecer Filtros
                </button>
              </div>
            </form>

            <!-- Columna derecha: Vista previa y resumen -->
            <div class="op-card fa-columna">
              <div class="op-card__cabecera">
                <h2 class="op-card__titulo">Vista Previa y Resumen</h2>
                <span class="op-badge op-badge--neutro">
                  {{ cargando ? 'Consultando...' : resumenNumerico.length ? 'Datos cargados' : 'Sin resultados' }}
                </span>
              </div>

              <div>
                <p class="fa-grupo-titulo">Filtros activos</p>
                <div class="fa-chips">
                  <span v-for="chip in filtrosActivos" :key="chip.clave" class="fa-chip">
                    <span>{{ chip.texto }}</span>
                    <button
                      v-if="chip.limpiar"
                      type="button"
                      :aria-label="`Quitar ${chip.texto}`"
                      @click="chip.limpiar()"
                    >
                      ×
                    </button>
                  </span>
                </div>
              </div>

              <div>
                <p class="fa-grupo-titulo">Resumen del reporte</p>
                <p v-if="cargando" class="op-estado-vacio">Consultando registros en backend...</p>
                <p v-else-if="resumenNumerico.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>
                <div v-else class="fa-resumen-nums">
                  <div v-for="item in resumenNumerico" :key="item.etiqueta" class="fa-resumen-nums__item">
                    <strong>{{ item.valor }}</strong>
                    <span>{{ item.etiqueta }}</span>
                  </div>
                </div>
              </div>

              <div>
                <p class="fa-grupo-titulo">Previsualización de datos</p>
                <p v-if="previewTabla.filas.length === 0" class="op-estado-vacio">
                  Sin registros para el período seleccionado
                </p>
                <div v-else class="tabla-rutas__contenedor">
                  <table class="tabla-rutas op-tabla-rutas">
                    <thead>
                      <tr class="tabla-rutas__encabezado">
                        <th v-for="col in previewTabla.columnas" :key="col" scope="col" class="tabla-rutas__th">
                          {{ col }}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(fila, idx) in previewTabla.filas" :key="idx" class="tabla-rutas__fila">
                        <td
                          v-for="(celda, cIdx) in fila"
                          :key="cIdx"
                          class="tabla-rutas__td"
                          :class="{ 'op-celda-fuerte': cIdx === 0, 'tabla-rutas__td--num': cIdx > 0 }"
                        >
                          {{ celda }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="db-accesos">
                <button type="button" class="db-btn-secundario" @click="emit('abrir', tipoReporte)">
                  Abrir vista completa del reporte
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
