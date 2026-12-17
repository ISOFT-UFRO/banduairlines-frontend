import type { ReporteDetalle } from '../../types/reportes/verReporte'

const PERIODOS_POR_CODIGO: Record<number, { periodo: string; factor: number; ocupacion: number }> = {
  1: { periodo: 'Julio 2026', factor: 0.9, ocupacion: 68.4 },
  2: { periodo: 'Agosto 2026', factor: 0.95, ocupacion: 69.8 },
  3: { periodo: 'Septiembre 2026', factor: 1.05, ocupacion: 72.1 },
  4: { periodo: 'Octubre 2026', factor: 1.0, ocupacion: 71.5 },
  5: { periodo: 'Noviembre 2026', factor: 1.08, ocupacion: 73.2 },
  6: { periodo: 'Diciembre 2026', factor: 1.12, ocupacion: 74.6 },
}

function construirDetalleReporte(codigo: number): ReporteDetalle {
  const info = PERIODOS_POR_CODIGO[codigo] ?? { periodo: 'Diciembre 2026', factor: 1, ocupacion: 71.5 }
  const esc = (n: number) => Math.max(1, Math.round(n * info.factor))

  const adultos = esc(3622)
  const ninos = esc(748)
  const bebes = esc(230)
  const total = adultos + ninos + bebes

  const business = esc(402)
  const premiumEconomy = esc(690)
  const economy = total - business - premiumEconomy

  const full = esc(690)
  const basic = esc(1265)
  const light = total - full - basic

  const r1 = Math.round(total * 0.35)
  const r2 = Math.round(total * 0.275)
  const r3 = Math.round(total * 0.225)
  const r4 = total - r1 - r2 - r3

  const pct = (cant: number) => Number(((cant / total) * 100).toFixed(1))

  return {
    codigo,
    parametros: {
      periodo: info.periodo,
      rutas: 'Todas',
      estadoReserva: 'Confirmadas',
      estadoPago: 'Pagados',
    },
    resumenEjecutivo: {
      ingresos: total * 30000,
      ventasConcretadas: total,
      ocupacionPromedio: info.ocupacion,
    },
    desgloseDemografico: {
      adultos,
      ninos,
      bebes,
    },
    adopcionCabina: {
      economy,
      premiumEconomy,
      business,
    },
    adopcionTarifa: {
      light,
      basic,
      full,
    },
    rendimientoRutas: [
      { ranking: 1, ruta: 'Temuco (ZCO) - Santiago (SCL)', cantidad: r1, participacion: pct(r1) },
      { ranking: 2, ruta: 'Puerto Montt (PMC) - Santiago (SCL)', cantidad: r2, participacion: pct(r2) },
      { ranking: 3, ruta: 'Concepción (CCP) - Santiago (SCL)', cantidad: r3, participacion: pct(r3) },
      { ranking: 4, ruta: 'La Serena (LSC) - Santiago (SCL)', cantidad: r4, participacion: pct(r4) },
    ],
  }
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
export async function obtenerDetalleReporte(codigo = 1): Promise<ReporteDetalle> {
  await esperar(180)
  return construirDetalleReporte(codigo)
}
