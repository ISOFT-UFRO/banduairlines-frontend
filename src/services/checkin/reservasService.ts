import { encabezadoAutorizacion, SesionRequeridaError } from './sesion'

// En desarrollo se usan rutas relativas: el proxy de Vite reenvía /api/v1 al backend y evita CORS.
// En producción, sin VITE_API_URL se usa el mismo dominio que sirve el frontend.
const API_URL: string = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export type EstadoCheckin = 'REALIZADO' | 'DISPONIBLE' | 'NO_DISPONIBLE'

// PeticionReservaQuery.java (Backend)
export interface BuscarReservaRequest {
  correo_electronico: string
  codigo_pnr: string
}

// PeticionReservaResponse.java (Backend)
export interface ReservaCheckin {
  pais_destino: string
  codigo_pnr: string
  fecha_salida: string // yyyy-MM-dd
  hora_salida: string // HH:mm
  check_in: EstadoCheckin
  nombres: string
  apellidos: string
  correo: string
}

// Usuario no registrado (ruta pública)
export async function buscarReserva(peticion: BuscarReservaRequest): Promise<ReservaCheckin | null> {
  const respuesta = await fetch(`${API_URL}/api/v1/checkin/invitado/reservas/buscar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(peticion),
  })

  if (respuesta.status === 400 || respuesta.status === 404) {
    return null
  }
  if (!respuesta.ok) {
    throw new Error(`Error ${respuesta.status} al buscar la reserva`)
  }
  return (await respuesta.json()) as ReservaCheckin
}

export async function listarReservasUsuario(): Promise<ReservaCheckin[]> {
  const respuesta = await fetch(`${API_URL}/api/v1/checkin/reservas`, {
    headers: encabezadoAutorizacion(),
  })

  if (respuesta.status === 401 || respuesta.status === 403) {
    throw new SesionRequeridaError()
  }
  if (!respuesta.ok) {
    throw new Error(`Error ${respuesta.status} al listar las reservas`)
  }
  return (await respuesta.json()) as ReservaCheckin[]
}
