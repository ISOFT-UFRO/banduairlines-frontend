import { encabezadoAutorizacion, SesionRequeridaError } from './sesion'
import type { BuscarReservaRequest } from './reservasService'

// En desarrollo se usan rutas relativas: el proxy de Vite reenvía /api/v1 al backend y evita CORS.
// En producción, sin VITE_API_URL se usa el mismo dominio que sirve el frontend.
const API_URL: string = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

// TarjetaResponseDTO.java (Backend)
export interface TarjetaEmbarque {
  codigo_pnr: string
  ciudad_origen: string
  ciudad_destino: string
  nombre: string
  apellido: string
  pais_origen: string
  pais_destino: string
  codigo_aerolinea: string
  fecha_salida: string // yyyy-MM-dd
  hora_sala: string // HH:mm:ss
  hora_cierre_embarque: string // HH:mm:ss
  puerta: string
  asiento: string | null
  numero_ticket: string
}

// Usuario registrado: solo devuelve tarjetas de reservas propias (token)
export async function listarTarjetas(codigoPnr: string): Promise<TarjetaEmbarque[]> {
  const respuesta = await fetch(
    `${API_URL}/api/v1/checkin/reservas/${encodeURIComponent(codigoPnr)}/tarjetas`,
    { headers: encabezadoAutorizacion() },
  )

  if (respuesta.status === 401 || respuesta.status === 403) {
    throw new SesionRequeridaError()
  }
  return leerTarjetas(respuesta)
}

// Usuario no registrado (ruta pública): exige PNR + correo de contacto
export async function listarTarjetasInvitado(peticion: BuscarReservaRequest): Promise<TarjetaEmbarque[]> {
  const respuesta = await fetch(`${API_URL}/api/v1/checkin/invitado/tarjetas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(peticion),
  })

  return leerTarjetas(respuesta)
}

async function leerTarjetas(respuesta: Response): Promise<TarjetaEmbarque[]> {
  if (respuesta.status === 404) {
    //Sin tarjetas
    return []
  }
  if (!respuesta.ok) {
    throw new Error(`Error ${respuesta.status} al listar las tarjetas de embarque`)
  }
  return (await respuesta.json()) as TarjetaEmbarque[]
}
