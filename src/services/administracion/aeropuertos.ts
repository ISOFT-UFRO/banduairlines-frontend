import { solicitar } from './api'
import type { Aeropuerto } from './rutas'

export type DatosAeropuerto = Record<'codigoIata' | 'nombre' | 'ciudad' | 'pais' | 'zonaHoraria', string>

export function obtenerAeropuerto(id: number, signal: AbortSignal) {
  return solicitar<Aeropuerto>('/admin/aeropuertos/' + id, { signal })
}

export function guardarAeropuerto(input: DatosAeropuerto, id?: number) {
  return solicitar<Aeropuerto>('/admin/aeropuertos' + (id ? '/' + id : ''), {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(input),
  })
}

export function eliminarAeropuerto(id: number) {
  return solicitar<void>('/admin/aeropuertos/' + id, { method: 'DELETE' })
}
