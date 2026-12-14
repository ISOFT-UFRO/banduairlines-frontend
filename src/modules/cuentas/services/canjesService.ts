import { solicitarConSesion } from './inicioSesionService'

import type {
  SolicitudCanje,
  RespuestaCanje
} from '../types/canje'

const RUTA_CANJES = '/api/v1/fidelizacion/canjes'

const FORMATO_CLAVE = /^[A-Za-z0-9-]{8,40}$/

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

  return solicitarConSesion<RespuestaCanje>(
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
}