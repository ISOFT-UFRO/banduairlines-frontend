// Lectura de credenciales para Pagos. Se copian los contratos (sin importar otros módulos):
//
// 1. Sesión compartida (Cuentas la escribe, la leen Check-in, Tracking y Reservas):
//    sessionStorage['banduairlines.sesion'] = { token, rol, nombre }.
// 2. Compra de invitado (Reservas la escribe en composables/reservas/reserva.ts):
//    sessionStorage['bandu.reserva.token.{reservaId}'] = compraToken, y el borrador del flujo en
//    sessionStorage['bandu.reserva.borrador'] = { reservaId, ... }. Ambos sobreviven a la ida y vuelta a Flow.

const CLAVE_SESION = 'banduairlines.sesion'
const PREFIJO_TOKEN_COMPRA = 'bandu.reserva.token.'
const CLAVE_BORRADOR = 'bandu.reserva.borrador'

function leerJson(clave: string): unknown {
  try {
    return JSON.parse(sessionStorage.getItem(clave) ?? 'null')
  } catch {
    return null
  }
}

/** JWT de la sesión compartida, o null si no hay sesión válida. */
export function obtenerTokenSesion(): string | null {
  const valor = leerJson(CLAVE_SESION) as { token?: unknown } | null
  return typeof valor?.token === 'string' && valor.token.length > 0 ? valor.token : null
}

/** Token de compra de invitado de una reserva (cabecera X-Compra-Token). */
export function obtenerTokenCompra(reservaId: number | null | undefined): string | null {
  if (!Number.isInteger(reservaId) || (reservaId as number) <= 0) return null
  return sessionStorage.getItem(PREFIJO_TOKEN_COMPRA + reservaId) || null
}

/** Reserva del flujo de compra en curso, si la hay. */
export function obtenerReservaEnCurso(): number | null {
  const valor = leerJson(CLAVE_BORRADOR) as { reservaId?: unknown } | null
  const id = valor?.reservaId
  return typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : null
}
