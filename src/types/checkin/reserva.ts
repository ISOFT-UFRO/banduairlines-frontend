
export type EstadoReserva = 'PENDIENTE_PAGO' | 'CONFIRMADA' | 'CANCELADA'

export type TipoPasajero = 'ADULTO' | 'NINO' | 'BEBE'

export interface Aeropuerto {
  codigo: string
  ciudad: string
}

export interface TramoReserva {
  numeroVuelo: string
  origen: Aeropuerto
  destino: Aeropuerto
  salida: string
  llegada: string
}

export interface PasajeroReserva {
  idPasajero: number
  nombre: string
  apellido: string
  tipo: TipoPasajero
  checkinRealizado: boolean
  recibeCupon: boolean
}

export interface PackTarifario {
  nombre: string
  permiteReembolso: boolean
}

export interface Reserva {
  pnr: string
  estado: EstadoReserva
  correoContacto: string
  pack: PackTarifario
  pasajeros: PasajeroReserva[]
  tramos: TramoReserva[]
}
