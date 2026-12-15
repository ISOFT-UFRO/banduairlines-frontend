import { solicitarConSesion } from './inicioSesionService'

import type {
  Beneficio,
  NivelFidelizacion,
  MotivoBloqueo
} from '../../types/cuentas/beneficio'

const RUTA_BENEFICIOS =
  '/api/v1/fidelizacion/beneficios'

export class ErrorContratoCatalogo extends Error {
  constructor(mensaje: string) {
    super(mensaje)
    this.name = 'ErrorContratoCatalogo'
  }
}

function esObjeto(
  dato: unknown
): dato is Record<string, unknown> {
  return (
    typeof dato === 'object' &&
    dato !== null &&
    !Array.isArray(dato)
  )
}

function esNivel(
  dato: unknown
): dato is NivelFidelizacion {
  return (
    dato === 'BASICO' ||
    dato === 'PLATA' ||
    dato === 'ORO'
  )
}

function esMotivoBloqueo(
  dato: unknown
): dato is MotivoBloqueo {
  return (
    dato === 'BENEFICIO_AGOTADO' ||
    dato === 'NIVEL_INSUFICIENTE' ||
    dato === 'PUNTOS_INSUFICIENTES'
  )
}

function validarBeneficio(dato: unknown): Beneficio {
  if (!esObjeto(dato)) {
    throw new ErrorContratoCatalogo(
      'El servidor devolvió un beneficio inválido.'
    )
  }

  const {
    idBeneficio,
    nombre,
    descripcion,
    nivelRequerido,
    costoPuntos,
    disponible,
    motivoBloqueo
  } = dato

  if (
    typeof idBeneficio !== 'number' ||
    !Number.isSafeInteger(idBeneficio) ||
    idBeneficio <= 0 ||
    typeof nombre !== 'string' ||
    nombre.trim().length === 0 ||
    !esNivel(nivelRequerido) ||
    typeof costoPuntos !== 'number' ||
    !Number.isSafeInteger(costoPuntos) ||
    costoPuntos <= 0 ||
    typeof disponible !== 'boolean'
  ) {
    throw new ErrorContratoCatalogo(
      'Los datos del beneficio no tienen el formato esperado.'
    )
  }

  if (
    descripcion != null &&
    typeof descripcion !== 'string'
  ) {
    throw new ErrorContratoCatalogo(
      'La descripción del beneficio es inválida.'
    )
  }

  if (
    motivoBloqueo != null &&
    !esMotivoBloqueo(motivoBloqueo)
  ) {
    throw new ErrorContratoCatalogo(
      'El motivo de bloqueo recibido es inválido.'
    )
  }

  return {
    idBeneficio,
    nombre,
    descripcion: descripcion ?? null,
    nivelRequerido,
    costoPuntos,
    disponible,
    motivoBloqueo: motivoBloqueo ?? null
  }
}

export async function obtenerCatalogoBeneficios(
  signal?: AbortSignal
): Promise<Beneficio[]> {
  const respuesta = await solicitarConSesion<unknown>(
    RUTA_BENEFICIOS,
    {
      method: 'GET',
      cache: 'no-store',
      signal
    }
  )

  if (!Array.isArray(respuesta)) {
    throw new ErrorContratoCatalogo(
      'El servidor no devolvió una lista de beneficios.'
    )
  }

  return respuesta.map(validarBeneficio)
}