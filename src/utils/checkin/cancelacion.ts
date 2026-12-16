import type { PasajeroReserva, Reserva, TramoReserva } from '../../types/checkin/reserva'


export const MS_POR_MINUTO = 60_000

export function nombreCompleto(pasajero: Pick<PasajeroReserva, 'nombre' | 'apellido'>): string {
  return `${pasajero.nombre} ${pasajero.apellido}`
}

export function unirNombres(nombres: string[]): string {
  if (nombres.length <= 1) return nombres[0] ?? ''
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
}

export function pluralizar(cantidad: number, singular: string, plural: string): string {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`
}

export function pasajerosConCheckin(reserva: Reserva): PasajeroReserva[] {
  return reserva.pasajeros.filter((pasajero) => pasajero.checkinRealizado)
}

export function pasajerosConCupon(reserva: Reserva): PasajeroReserva[] {
  if (!reserva.pack.permiteReembolso) return []
  return reserva.pasajeros.filter((pasajero) => !pasajero.checkinRealizado)
}

export function motivoNoCancelable(reserva: Pick<Reserva, 'pnr' | 'estado'>): string | null {
  switch (reserva.estado) {
    case 'CONFIRMADA':
      return null
    case 'PENDIENTE_PAGO':
      return `La reserva ${reserva.pnr} todavía no está pagada, así que no se puede cancelar desde aquí. Si no completas el pago, se anulará automáticamente.`
    case 'CANCELADA':
      return `La reserva ${reserva.pnr} ya está cancelada.`
  }
}

export function primerTramo(reserva: Reserva): TramoReserva {
  const [primero, ...resto] = reserva.tramos
  if (!primero) throw new Error(`La reserva ${reserva.pnr} no tiene tramos`)
  return resto.reduce(
    (menor, tramo) => (Date.parse(tramo.salida) < Date.parse(menor.salida) ? tramo : menor),
    primero,
  )
}

export function ultimoTramo(reserva: Reserva): TramoReserva {
  const [primero, ...resto] = reserva.tramos
  if (!primero) throw new Error(`La reserva ${reserva.pnr} no tiene tramos`)
  return resto.reduce(
    (mayor, tramo) => (Date.parse(tramo.salida) > Date.parse(mayor.salida) ? tramo : mayor),
    primero,
  )
}

export function minutosParaSalida(reserva: Reserva, ahora: Date): number {
  return Math.floor((Date.parse(primerTramo(reserva).salida) - ahora.getTime()) / MS_POR_MINUTO)
}

export function puedeCancelarOnline(reserva: Reserva, ahora: Date, minutosLimite: number): boolean {
  const msRestantes = Date.parse(primerTramo(reserva).salida) - ahora.getTime()
  return msRestantes >= minutosLimite * MS_POR_MINUTO
}

export function codigoCupon(pnr: string, indice: number): string {
  return `CUP-${pnr}-${String(indice + 1).padStart(2, '0')}`
}

export function esCorreoValido(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())
}

export function rutaDelViaje(reserva: Reserva): string {
  return `${primerTramo(reserva).origen.ciudad} → ${ultimoTramo(reserva).destino.ciudad}`
}
