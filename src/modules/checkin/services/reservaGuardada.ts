// Reserva encontrada en el formulario invitado
import type { ReservaCheckin } from './reservasService'

const CLAVE_RESERVA = 'checkin:reserva'

export function guardarReserva(reserva: ReservaCheckin): void {
  try {
    sessionStorage.setItem(CLAVE_RESERVA, JSON.stringify(reserva))
  } catch {
    // sessionStorage no disponible (modo privado, etc.)
  }
}

export function obtenerReserva(): ReservaCheckin | null {
  try {
    const guardada = sessionStorage.getItem(CLAVE_RESERVA)
    return guardada ? (JSON.parse(guardada) as ReservaCheckin) : null
  } catch {
    return null
  }
}
