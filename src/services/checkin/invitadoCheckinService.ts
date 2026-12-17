const API_BASE: string = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export interface PasajeroInvitadoCheckin {
  nombres: string
  apellidos: string
  check_in?: string | boolean
}

export interface PasajeroInvitadoCheckinRequest {
  nombres: string
  apellidos: string
}

function esPasajeroInvitado(valor: unknown): valor is PasajeroInvitadoCheckin {
  if (typeof valor !== 'object' || valor === null) return false
  const pasajero = valor as Record<string, unknown>

  return (
    typeof pasajero.nombres === 'string' &&
    typeof pasajero.apellidos === 'string' &&
    (pasajero.check_in === undefined ||
      typeof pasajero.check_in === 'string' ||
      typeof pasajero.check_in === 'boolean')
  )
}

async function mensajeDeError(respuesta: Response, accion: string): Promise<string> {
  const cuerpo = await respuesta.text()
  let mensaje: string | undefined

  if (cuerpo) {
    try {
      const datos: unknown = JSON.parse(cuerpo)
      if (typeof datos === 'object' && datos !== null) {
        const posibleMensaje = (datos as Record<string, unknown>).message
        if (typeof posibleMensaje === 'string' && posibleMensaje.trim()) {
          mensaje = posibleMensaje.trim()
        }
      }
    } catch {
      mensaje = undefined
    }
  }

  if (mensaje) return mensaje
  if (respuesta.status === 409) return 'No se pudo completar la operación por el estado actual de la reserva.'
  return `Error ${respuesta.status} al ${accion}`
}

async function postInvitado(ruta: string, cuerpo: unknown, accion: string): Promise<unknown> {
  const respuesta = await fetch(`${API_BASE}${ruta}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })

  if (!respuesta.ok) throw new Error(await mensajeDeError(respuesta, accion))
  const datos: unknown = await respuesta.json()
  return datos
}

export async function listarPasajerosInvitado(
  pnr: string,
  apellidos: string,
): Promise<PasajeroInvitadoCheckin[]> {
  const datos: unknown = await postInvitado(
    '/api/v1/checkin/invitado/pasajeros',
    { pnr, apellidos },
    'cargar los pasajeros del check-in',
  )

  if (!Array.isArray(datos) || !datos.every(esPasajeroInvitado)) {
    throw new Error('La respuesta de pasajeros tiene un formato no válido')
  }

  return datos
}

export async function realizarCheckinInvitado(
  pnr: string,
  apellidos: string,
  pasajeros: PasajeroInvitadoCheckinRequest[],
): Promise<void> {
  const respuesta = await fetch(`${API_BASE}/api/v1/checkin/invitado/checkin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pnr, apellidos, pasajeros }),
  })

  if (!respuesta.ok) {
    throw new Error(await mensajeDeError(respuesta, 'realizar el check-in'))
  }
}
