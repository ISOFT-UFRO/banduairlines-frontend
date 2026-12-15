export interface ParametrosExportacionReporte {
  periodo: string
  rutas: string
  estadoReserva: string
  estadoPago: string
}

export interface ResumenEjecutivoReporte {
  ingresos: number
  ventasConcretadas: number
  ocupacionPromedio: number
}

export interface DesgloseDemograficoReporte {
  adultos: number
  ninos: number
  bebes: number
}

export interface AdopcionCabinaReporte {
  economy: number
  premiumEconomy: number
  business: number
}

export interface AdopcionTarifaReporte {
  light: number
  basic: number
  full: number
}

export interface RendimientoRutaItem {
  ranking: number
  ruta: string
  cantidad: number
  participacion: number
}

export interface ReporteDetalle {
  codigo: number
  parametros: ParametrosExportacionReporte
  resumenEjecutivo: ResumenEjecutivoReporte
  desgloseDemografico: DesgloseDemograficoReporte
  adopcionCabina: AdopcionCabinaReporte
  adopcionTarifa: AdopcionTarifaReporte
  rendimientoRutas: RendimientoRutaItem[]
}
