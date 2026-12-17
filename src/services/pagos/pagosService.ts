import type { BoletaApi, PagoDetalle } from '../../types/pagos/pagos'
import { solicitarArchivo, solicitarJson } from './http'

function id(valor: number): string {
  if (!Number.isInteger(valor) || valor <= 0) throw new RangeError('Identificador no válido.')
  return String(valor)
}

export const pagosService = {
  /** Estado y detalle de un pago. Autoriza: dueño (JWT), ADMINISTRADOR o X-Compra-Token. */
  obtenerPago: (pagoId: number, compraToken?: string | null) =>
    solicitarJson<PagoDetalle>(`/${id(pagoId)}`, { compraToken }),

  /** Boleta de una reserva pagada (mismo endpoint que usa Reservas para el comprobante). */
  obtenerBoletaPorReserva: (reservaId: number, compraToken?: string | null) =>
    solicitarJson<BoletaApi>(`/reservas/${id(reservaId)}/boleta`, { compraToken }),

  /** Boleta por id, para el pasajero autenticado. */
  obtenerBoleta: (boletaId: number) => solicitarJson<BoletaApi>(`/boletas/${id(boletaId)}`),

  descargarPdf: (boletaId: number, compraToken?: string | null) =>
    solicitarArchivo(`/boletas/${id(boletaId)}/pdf`, { compraToken }),
}
