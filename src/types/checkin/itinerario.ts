import type { TramoReserva } from './reserva'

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
  estado: EstadoVuelo
  retrasoMinutos: number
  puerta: string | null
}

export interface Itinerario {
  pnr: string
  // Mientras se reasigna un vuelo los tramos no se muestran.
  enReasignacion: boolean
  actualizadoEn: string
  tramos: TramoItinerario[]
}
