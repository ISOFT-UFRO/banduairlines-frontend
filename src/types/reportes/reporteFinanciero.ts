import type { PeriodoOperacional } from './reporteOperacional'

export type EstadoPagoFiltro = '' | 'PAGADO' | 'PENDIENTE' | 'RECHAZADO'

export interface FiltroReporteFinanciero {
  periodo: PeriodoOperacional
  desde: string
  hasta: string
  pasarela?: string
  estadoPago?: EstadoPagoFiltro
}

export interface PuntoEvolucionFinancieraApi {
  fecha: string
  confirmadosClp: number
  pendientesExpiradosClp: number
  rechazadosClp: number
  transaccionesConfirmadas: number
  transaccionesTotales: number
  reservasExpiradas: number
}

export interface ParticipacionMedioPagoApi {
  medioPago: string
  montoClp: number
  porcentaje: number
  cantidad?: number
}

export interface TransaccionConciliacionApi {
  ordenFlow: string
  codigoReserva: string
  fechaHora: string
  medioPago: string
  montoClp: number
  estado: 'PAGADO' | 'PENDIENTE' | 'RECHAZADO' | string
  resultado: string
}

export interface MotivoReembolsoApi {
  motivo: string
  porcentaje: number
  cantidad?: number
}

export interface ReporteFinancieroResponse {
  desde: string
  hasta: string
  fechaMinimaDisponible?: string | null
  pasarela: string | null
  estadoPago: string | null
  pasarelasDisponibles?: string[]
  kpis: {
    recaudacionConfirmadaClp: number
    deltaRecaudacionPct: number | null
    pagosProcesados: number
    deltaPagosPct: number | null
    tasaExitoPagoPct: number
    deltaTasaExitoPct: number | null
    reembolsosYCuponesClp: number
    deltaReembolsosPct?: number | null
    cuponesEmitidos: number
    reservasExpiradas: number
    deltaExpiradasPct?: number | null
    montoExpiradoClp: number
  }
  evolucionDiaria: PuntoEvolucionFinancieraApi[]
  participacionMediosPago: ParticipacionMedioPagoApi[]
  conciliacionTransacciones: TransaccionConciliacionApi[]
  gestionDevoluciones: {
    cuponesEmitidosCantidad: number
    cuponesEmitidosClp: number
    cuponesUtilizadosCantidad: number
    cuponesUtilizadosClp: number
    porcentajeCanjeados: number
    porcentajeVigentes: number
    motivosReembolso: MotivoReembolsoApi[]
  }
}
