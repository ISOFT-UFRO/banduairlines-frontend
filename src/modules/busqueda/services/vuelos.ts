import type { PasajerosBusqueda } from '../types/pasajeros'

export interface Aeropuerto {
  id: number
  codigoIata: string
  nombre: string
  ciudad: string
}

export interface TramoVuelo {
  id: number
  codigoVuelo: string
  origen: Aeropuerto
  destino: Aeropuerto
  salidaProgramada: string
  llegadaProgramada: string
}

export interface AlternativaVuelo {
  tramos: TramoVuelo[]
  precioDesde: number
  cantidadEscalas: number
  salidaProgramada: string
  llegadaProgramada: string
  duracionTotalMin: number
}

export interface CriteriosVuelo {
  origenId: number
  destinoId: number
  fecha: string
  pasajeros: PasajerosBusqueda
}

const apiUrl = (import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : ''))
  .replace(/\/+$/, '')

export async function consultar<T>(ruta: string, signal?: AbortSignal): Promise<T> {
  const respuesta = await fetch(apiUrl + '/api/v1/busqueda/' + ruta, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!respuesta.ok) {
    if (respuesta.status >= 400 && respuesta.status < 500) {
      const error = await respuesta.json().catch(() => null)
      if (typeof error?.message === 'string') throw new Error(error.message)
    }
    throw new Error('El servicio de vuelos no está disponible. Intenta nuevamente.')
  }
  if (!respuesta.headers.get('content-type')?.includes('application/json')) {
    throw new Error('El servicio de vuelos no está disponible. Intenta nuevamente.')
  }
  return respuesta.json()
}

export function listarAeropuertos(signal?: AbortSignal) {
  return consultar<Aeropuerto[]>('aeropuertos', signal)
}

export function buscarAlternativas(criterios: CriteriosVuelo, signal?: AbortSignal) {
  const { origenId, destinoId, fecha, pasajeros } = criterios
  const parametros = new URLSearchParams({
    origenId: String(origenId),
    destinoId: String(destinoId),
    fecha,
    cantidadAdultos: String(pasajeros.cantidadAdultos),
    cantidadNinos: String(pasajeros.cantidadNinos),
    cantidadBebes: String(pasajeros.cantidadBebes),
  })
  return consultar<AlternativaVuelo[]>('vuelos/comparar?' + parametros, signal)
}
