import type { ReporteDetalle } from '../types/verReporte'

const DETALLE_REPORTE_BASE: ReporteDetalle = {
  codigo: 45,
  parametros: {
    periodo: '16/05/2026',
    rutas: 'Todas',
    estadoReserva: 'Confirmadas',
    estadoPago: 'Pagados',
  },
  resumenEjecutivo: {
    ingresos: 13016000,
    ventasConcretadas: 433,
    ocupacionPromedio: 73.9,
  },
  desgloseDemografico: {
    adultos: 234,
    ninos: 171,
    bebes: 28,
  },
  adopcionCabina: {
    economy: 321,
    premiumEconomy: 62,
    business: 50,
  },
  adopcionTarifa: {
    light: 356,
    basic: 44,
    full: 33,
  },
  rendimientoRutas: [
    { ranking: 1, ruta: 'SCL - CJC (Santiago - Calama)', cantidad: 134, participacion: 30.9 },
    { ranking: 2, ruta: 'SCL - PMC (Santiago - Puerto Montt)', cantidad: 112, participacion: 25.9 },
    { ranking: 3, ruta: 'SCL - ZCO (Santiago - Temuco)', cantidad: 89, participacion: 20.6 },
    { ranking: 4, ruta: 'SCL - ANF (Santiago - Antofagasta)', cantidad: 61, participacion: 14.1 },
    { ranking: 5, ruta: 'SCL - CCP (Santiago - Concepción)', cantidad: 37, participacion: 8.5 },
  ],
}

function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms)
  })
}

/**
 * Obtiene el detalle estadístico de un reporte comercial por su código.
 * TODO: Conectar con el endpoint real del backend usando el cliente HTTP de `core/`.
 */
export async function obtenerDetalleReporte(codigo = 45): Promise<ReporteDetalle> {
  await esperar(180)

  return {
    ...DETALLE_REPORTE_BASE,
    codigo,
    parametros: { ...DETALLE_REPORTE_BASE.parametros },
    resumenEjecutivo: { ...DETALLE_REPORTE_BASE.resumenEjecutivo },
    desgloseDemografico: { ...DETALLE_REPORTE_BASE.desgloseDemografico },
    adopcionCabina: { ...DETALLE_REPORTE_BASE.adopcionCabina },
    adopcionTarifa: { ...DETALLE_REPORTE_BASE.adopcionTarifa },
    rendimientoRutas: DETALLE_REPORTE_BASE.rendimientoRutas.map((item) => ({ ...item })),
  }
}
