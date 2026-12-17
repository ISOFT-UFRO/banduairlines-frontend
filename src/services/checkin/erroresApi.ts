import type { CodigoErrorCancelacion } from '../../types/checkin/cancelacion'
import { ErrorCancelacion } from './cancelacionService'

export interface RespuestaErrorApi {
  timestamp?: string
  status?: number
  error?: string
  code?: string
  message?: string
  path?: string
  details?: { campo: string; mensaje: string }[]
}

export type OperacionCancelacion = 'obtener' | 'cancelar'

const MENSAJES: Record<CodigoErrorCancelacion, string> = {
  RESERVA_NO_ENCONTRADA: 'No encontramos la reserva. Revisa el código e inténtalo de nuevo.',
  RESERVA_NO_CANCELABLE: 'Esta reserva no se puede cancelar en línea.',
  FUERA_DE_PLAZO: 'Faltan menos de 1 hora para la salida.',
  EMISION_CUPONES: 'El servicio de cupones no respondió.',
  NO_AUTENTICADO: 'Tu sesión expiró. Inicia sesión de nuevo para continuar.',
  ACCESO_DENEGADO: 'No tienes permiso para gestionar esta reserva.',
  DEMASIADOS_INTENTOS: 'Hiciste demasiados intentos. Espera unos minutos antes de volver a intentarlo.',
  SIN_CONEXION: 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
  SERVICIO_NO_DISPONIBLE: 'La cancelación en línea aún no está disponible.',
  DESCONOCIDO: 'Ocurrió un error inesperado. Inténtalo de nuevo más tarde.',
}

const CON_MENSAJE_PROPIO = new Set<CodigoErrorCancelacion>([
  'NO_AUTENTICADO',
  'ACCESO_DENEGADO',
  'DEMASIADOS_INTENTOS',
  'SIN_CONEXION',
  'SERVICIO_NO_DISPONIBLE',
  'DESCONOCIDO',
])

export function codigoDesdeApi(
  operacion: OperacionCancelacion,
  status: number,
  code?: string,
): CodigoErrorCancelacion {
  switch (code) {
    case 'FUERA_DE_PLAZO':
    case 'EMISION_CUPONES':
    case 'DEMASIADOS_INTENTOS':
    case 'NO_AUTENTICADO':
    case 'ACCESO_DENEGADO':
      return code
    case 'RECURSO_NO_ENCONTRADO':
    case 'RESERVA_NO_ENCONTRADA':
      return 'RESERVA_NO_ENCONTRADA'
    case 'RESERVA_YA_CANCELADA':
    case 'RESERVA_NO_CONFIRMADA':
    case 'VUELO_YA_SALIO':
    case 'RESERVA_SIN_VUELOS':
    case 'ESTADO_INVALIDO':
    case 'CONFLICTO':
    case 'REGLA_NEGOCIO':
      return 'RESERVA_NO_CANCELABLE'
    // El endpoint no existe en el backend desplegado: no confundirlo con una reserva inexistente.
    case 'ERROR_HTTP_404':
    case 'ERROR_HTTP_405':
      return 'SERVICIO_NO_DISPONIBLE'
    // Otra operación tocó la reserva a la vez: se puede reintentar.
    case 'CONFLICTO_CONCURRENCIA':
    case 'RESTRICCION_DE_DATOS':
      return 'DESCONOCIDO'
    case 'SERVICIO_EXTERNO':
      return operacion === 'cancelar' ? 'EMISION_CUPONES' : 'DESCONOCIDO'
  }
  if (status === 0) return 'SIN_CONEXION'
  if (status === 401) return 'NO_AUTENTICADO'
  if (status === 403) return 'ACCESO_DENEGADO'
  if (status === 404) return 'RESERVA_NO_ENCONTRADA'
  if (status === 409) return 'RESERVA_NO_CANCELABLE'
  if (status === 429) return 'DEMASIADOS_INTENTOS'
  return 'DESCONOCIDO'
}

export function errorDesdeApi(
  operacion: OperacionCancelacion,
  status: number,
  cuerpo: unknown,
): ErrorCancelacion {
  const datos = (typeof cuerpo === 'object' && cuerpo !== null ? cuerpo : {}) as RespuestaErrorApi
  const codigo = codigoDesdeApi(operacion, status, datos.code)
  const mensajeBackend = datos.message?.trim()
  const mensaje = !CON_MENSAJE_PROPIO.has(codigo) && mensajeBackend ? mensajeBackend : MENSAJES[codigo]
  return new ErrorCancelacion(codigo, mensaje)
}

export function mensajePorDefecto(codigo: CodigoErrorCancelacion): string {
  return MENSAJES[codigo]
}
