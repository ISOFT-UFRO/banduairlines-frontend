export interface DiaConsolidadoApi {
  fecha: string
  ingresosClp: number
  ingresoTarifasClp: number
  ingresosExtrasClp: number
  pasajeros: number
  ocupacionPct: number
  vuelosTotales: number
  vuelosEnHora: number
  vuelosRetrasados: number
  vuelosProgramados?: number
  vuelosEnCurso?: number
  puntualidadOtpPct: number
  retrasoPromedioMin: number
  transaccionesExitosas: number
  observacion?: string | null
}

export interface ReporteResumenTresDiasResponse {
  desde: string
  hasta: string
  fechaMinimaDisponible?: string | null
  kpis: {
    ingresosTotalesClp: number
    deltaIngresosPct: number | null
    ocupacionPromedioPct: number
    deltaOcupacionPct: number | null
    puntualidadOtpPct: number
    deltaPuntualidadOtpPct: number | null
    pasajerosTransportados: number
    deltaPasajerosPct?: number | null
    vuelosOperados: number
    deltaVuelosPct?: number | null
  }
  dias: DiaConsolidadoApi[]
}
