import { solicitarConSesion } from './inicioSesionService'

import type {
  SolicitudCanje,
  RespuestaCanje
} from '../../types/cuentas/canje'

const RUTA_CANJES = '/api/v1/fidelizacion/canjes'
const FORMATO_CLAVE = /^[A-Za-z0-9-]{8,40}$/

export class ErrorContratoCanje extends Error {
  constructor() {
    super(
      'El servidor devolvió una respuesta de canje incompleta o inválida.'
    )
    this.name = 'ErrorContratoCanje'
  }
}

function esObjeto(
  valor: unknown
): valor is Record<string, unknown> {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    !Array.isArray(valor)
  )
}

function enteroSeguro(
  valor: unknown,
  positivo = false
): valor is number {
  return (
    typeof valor === 'number' &&
    Number.isSafeInteger(valor) &&
    (positivo ? valor > 0 : valor >= 0)
  )
}

function validarRespuesta(
  valor: unknown,
  idBeneficio: number
): RespuestaCanje {
  if (
    !esObjeto(valor) ||
    !esObjeto(valor.movimiento)
  ) {
    throw new ErrorContratoCanje()
  }

  const movimiento = valor.movimiento

  if (
    !enteroSeguro(valor.idCanje, true) ||
    !enteroSeguro(valor.saldoAnterior) ||
    !enteroSeguro(valor.puntosDescontados, true) ||
    !enteroSeguro(valor.saldoActual) ||
    valor.saldoAnterior - valor.puntosDescontados !==
      valor.saldoActual ||
    !enteroSeguro(movimiento.idMovimiento, true) ||
    movimiento.idMovimiento !== valor.idCanje ||
    movimiento.tipo !== 'CANJE' ||
    typeof movimiento.cantidadPuntos !== 'number' ||
    !Number.isSafeInteger(movimiento.cantidadPuntos) ||
    movimiento.cantidadPuntos !==
      -valor.puntosDescontados ||
    movimiento.idBeneficio !== idBeneficio ||
    typeof movimiento.fecha !== 'string' ||
    !Number.isFinite(Date.parse(movimiento.fecha)) ||
    (
      movimiento.descripcion !== null &&
      typeof movimiento.descripcion !== 'string'
    ) ||
    (
      movimiento.codigoPNR !== null &&
      typeof movimiento.codigoPNR !== 'string'
    )
  ) {
    throw new ErrorContratoCanje()
  }

  return valor as unknown as RespuestaCanje
}

export function generarClaveCanje(): string {
  return crypto.randomUUID()
}

export async function realizarCanje(
  solicitud: SolicitudCanje,
  claveIdempotencia: string
): Promise<RespuestaCanje> {
  if (
    !Number.isSafeInteger(solicitud.idBeneficio) ||
    solicitud.idBeneficio <= 0
  ) {
    throw new Error(
      'El identificador del beneficio no es válido.'
    )
  }

  if (!FORMATO_CLAVE.test(claveIdempotencia)) {
    throw new Error(
      'La clave de idempotencia no es válida.'
    )
  }

  const respuesta = await solicitarConSesion<unknown>(
    RUTA_CANJES,
    {
      method: 'POST',
      headers: {
        'Clave-Idempotencia': claveIdempotencia
      },
      body: JSON.stringify(solicitud),
      cache: 'no-store',
      redirect: 'error'
    }
  )

  return validarRespuesta(
    respuesta,
    solicitud.idBeneficio
  )
}