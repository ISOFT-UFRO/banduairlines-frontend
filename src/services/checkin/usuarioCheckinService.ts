import { encabezadoAutorizacion, SesionRequeridaError } from './sesion'

const API_BASE: string = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export interface PasajeroCheckin {
  nombres: string
  apellidos: string
  check_in?: string | boolean
}

export interface PasajeroCheckinRequest {
  nombres: string
  apellidos: string
}

function encabezadosAutenticados(): Record<string, string> {
  const autorizacion = encabezadoAutorizacion()
  if (!autorizacion.Authorization) throw new SesionRequeridaError()

  return autorizacion
}

function esPasajeroCheckin(valor: unknown): valor is PasajeroCheckin {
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

function comprobarAutorizacion(respuesta: Response): void {
  if (respuesta.status === 401 || respuesta.status === 403) {
    throw new SesionRequeridaError()
  }
}

export async function listarPasajerosUsuario(pnr: string): Promise<PasajeroCheckin[]> {
  const respuesta = await fetch(`${API_BASE}/api/v1/checkin/usuario/pasajeros`, {
    method: 'POST',
    headers: {
      ...encabezadosAutenticados(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ pnr }),
  })

  comprobarAutorizacion(respuesta)
  if (!respuesta.ok) {
    throw new Error(`Error ${respuesta.status} al cargar los pasajeros del check-in`)
  }

  const datos: unknown = await respuesta.json()
  if (!Array.isArray(datos) || !datos.every(esPasajeroCheckin)) {
    throw new Error('La respuesta de pasajeros tiene un formato no válido')
  }

  return datos
}

export async function realizarCheckinUsuario(
  pnr: string,
  pasajeros: PasajeroCheckinRequest[],
): Promise<void> {
  const respuesta = await fetch(`${API_BASE}/api/v1/checkin/usuario/checkin`, {
    method: 'POST',
    headers: {
      ...encabezadosAutenticados(),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ pnr, pasajeros }),
  })

  comprobarAutorizacion(respuesta)
  if (!respuesta.ok) {
    throw new Error(`Error ${respuesta.status} al realizar el check-in`)
  }
}
