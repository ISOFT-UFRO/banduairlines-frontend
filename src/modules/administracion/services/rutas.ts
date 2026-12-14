import { solicitar } from './api'

export interface Ruta {
  id: number
  origenId: number
  origenCodigoIata: string
  origenCiudad: string
  destinoId: number
  destinoCodigoIata: string
  destinoCiudad: string
  distanciaKm: number | null
  duracionMin: number | null
  activa: boolean
}

export type DatosRuta = Pick<Ruta, 'origenId' | 'destinoId' | 'distanciaKm' | 'duracionMin' | 'activa'>

export interface Aeropuerto {
  id: number
  codigoIata: string
  nombre: string
  ciudad: string
  pais: string | null
  zonaHoraria: string | null
}

interface Page<T> {
  content: T[]
  totalPages: number
  totalElements: number
}

export function listarRutas(
  { page, size, search, active }: { page: number; size: number; search?: string; active?: boolean },
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({ pagina: String(page), tamano: String(size) })
  if (search?.trim()) query.set('buscar', search.trim())
  if (active !== undefined) query.set('activa', String(active))
  return solicitar<Page<Ruta>>('/admin/rutas?' + query, { signal })
}

export function listarRutasActivas(signal: AbortSignal) {
  return solicitar<Ruta[]>('/admin/rutas/todas?activa=true', { signal })
}

export function obtenerRuta(id: string, signal: AbortSignal) {
  return solicitar<Ruta>('/admin/rutas/' + id, { signal })
}

export function listarAeropuertos(signal: AbortSignal) {
  return solicitar<Aeropuerto[]>('/busqueda/aeropuertos', { signal })
}

export function guardarRuta(input: DatosRuta, id?: string) {
  return solicitar<Ruta>(id ? '/admin/rutas/' + id : '/admin/rutas', {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(input),
  })
}

export function cambiarEstadoRuta(id: number, activa: boolean) {
  return solicitar<Ruta>('/admin/rutas/' + id + '/estado', {
    method: 'PATCH',
    body: JSON.stringify({ activa }),
  })
}

export function codigoRuta(route: Ruta) {
  return route.origenCodigoIata + '-' + route.destinoCodigoIata
}
