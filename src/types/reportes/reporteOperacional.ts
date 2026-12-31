export type PeriodoOperacional = '30d' | '14d' | '7d'
export type ClaseCabinaOperacional = '' | 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS'

export interface FiltroReporteOperacional {
  periodo: PeriodoOperacional
  desde: string
  hasta: string
  rutaId?: number
  claseCabina?: Exclude<ClaseCabinaOperacional, ''>
}

export interface RutaCatalogoApi {
  id: number
  origenId?: number
  origenCodigoIata: string
  origenCiudad: string
  destinoId?: number
  destinoCodigoIata: string
  destinoCiudad: string
  distanciaKm?: number
  duracionMin?: number
  activa?: boolean
}

export interface PuntoEvolucionDiariaApi {
  fecha: string
  puntualidadOtpPct: number
  retrasoPromedioMin: number
  vuelosOperados: number
  pasajeros: number
}

export interface DesgloseEstadoApi {
  estado: string
  cantidad: number
  porcentaje: number
}

export interface RendimientoRutaOperacionalApi {
  rutaId: number
  rutaIata: string
  origenDestino: string
  vuelos: number
  ocupacionPct: number
  pasajeros: number
  puntualidadOtpPct: number
  retrasoPromedioMin: number
}

export interface MotivoRetrasoApi {
  motivo: string
  minutosAcumulados: number
  cantidadEventos: number
}

export interface ReporteOperacionalResponse {
  desde: string
  hasta: string
  fechaMinimaDisponible?: string | null
  rutaId: number | null
  claseCabina: string | null
  kpis: {
    puntualidadOtpPct: number
    deltaPuntualidadOtpPct: number | null
    ocupacionPct: number
    deltaOcupacionPct: number | null
    vuelosOperados: number
    deltaVuelosPct: number | null
    pasajerosTransportados: number
    deltaPasajerosPct: number | null
    flota: {
      activas: number
      mantenimiento: number
      retiradas: number
      total: number
    }
  }
  evolucionDiaria: PuntoEvolucionDiariaApi[]
  desgloseEstados: DesgloseEstadoApi[]
  rendimientoPorRuta: RendimientoRutaOperacionalApi[]
  motivosRetraso: MotivoRetrasoApi[]
  eventosCambioEstado: {
    cambiosManuales: number
    cambiosSistema: number
    totalEventos: number
  }
}
