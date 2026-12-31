import type { PeriodoOperacional } from './reporteOperacional'

export interface FiltroReporteComercial {
  periodo: PeriodoOperacional
  desde: string
  hasta: string
  rutaId?: number
  packTarifarioId?: number
}

export interface PackTarifarioCatalogoApi {
  id: number
  nombre: string
  activo: boolean
}

export interface PuntoEvolucionComercialApi {
  fecha: string
  ingresosClp: number
  boletosVendidos: number
}

export interface VentaPackCabinaApi {
  etiqueta: string
  cantidadBoletos: number
  porcentaje: number
  ingresosClp?: number
}

export interface RendimientoRutaComercialApi {
  rutaId: number
  rutaIata: string
  origenDestino: string
  boletosVendidos: number
  ocupacionPct: number
  ingresoTarifasClp: number
  ingresoExtrasClp: number
  totalRecaudadoClp: number
}

export interface IngresoExtraApi {
  tipo?: string
  nombre: string
  ingresosClp: number
  cantidad?: number
}

export interface ReporteComercialResponse {
  desde: string
  hasta: string
  fechaMinimaDisponible?: string | null
  rutaId: number | null
  packTarifarioId: number | null
  kpis: {
    ingresosTotalesClp: number
    deltaIngresosPct: number | null
    boletosVendidos: number
    deltaBoletosPct: number | null
    ticketPromedioClp: number
    deltaTicketPromedioPct: number | null
    ingresosExtrasClp: number
    porcentajeExtrasSobreVentas: number
    deltaExtrasPct?: number | null
    ocupacionComercialPct: number
    deltaOcupacionPct: number | null
  }
  evolucionDiaria: PuntoEvolucionComercialApi[]
  ventasPorPackYCabina: VentaPackCabinaApi[]
  rutasRentables: RendimientoRutaComercialApi[]
  ingresosPorExtras: IngresoExtraApi[]
  resumenComprasExtras: {
    porcentajePasajerosConExtras: number
    promedioExtrasPorBoletoClp: number
  }
}
