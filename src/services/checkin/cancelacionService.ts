import type {
  CodigoErrorCancelacion,
  ResultadoCancelacion,
  SolicitudCancelacion,
} from '../../types/checkin/cancelacion'
import type { Reserva } from '../../types/checkin/reserva'

export interface CancelacionService {
  obtenerReserva(pnr: string): Promise<Reserva>
  cancelarReserva(solicitud: SolicitudCancelacion): Promise<ResultadoCancelacion>
}

export class ErrorCancelacion extends Error {
  readonly codigo: CodigoErrorCancelacion

  constructor(codigo: CodigoErrorCancelacion, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorCancelacion'
    this.codigo = codigo
  }
}

export function codigoDeError(error: unknown): CodigoErrorCancelacion {
  return error instanceof ErrorCancelacion ? error.codigo : 'DESCONOCIDO'
}

export function mensajeDeError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Ocurrió un error inesperado'
}
