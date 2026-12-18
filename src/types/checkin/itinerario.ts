import type { EstadoReserva, TramoReserva } from './reserva'

// EstadoVuelo.java (Backend)
export type EstadoVuelo =
  | 'PROGRAMADO'
  | 'EMBARCANDO'
  | 'DESPEGADO'
  | 'EN_VUELO'
  | 'ATERRIZADO'
  | 'RETRASADO'
  | 'CANCELADO'

export interface TramoItinerario extends TramoReserva {
  aeronave: string | null
  // null cuando el backend no informa el estado del vuelo.
  estado: EstadoVuelo | null
  retrasoMinutos: number
  // Horario con el retraso incluido; null si no se conoce.
  salidaEstimada: string | null
  llegadaEstimada: string | null
  puerta: string | null
}

export interface Itinerario {
  pnr: string
  estadoReserva: EstadoReserva
  // Mientras se reasigna un vuelo los tramos no se muestran.
  enReasignacion: boolean
  actualizadoEn: string
  tramos: TramoItinerario[]
}
