import type { ClaseCabinaDisponibilidad } from '../types/disponibilidad'
import type { PasajerosBusqueda } from '../types/pasajeros'
import { consultarBusqueda } from './apiBusqueda'

export function obtenerDisponibilidad(vueloId: number, pasajeros: PasajerosBusqueda, signal?: AbortSignal) {
  const parametros = new URLSearchParams({
    cantidadAdultos: String(pasajeros.cantidadAdultos),
    cantidadNinos: String(pasajeros.cantidadNinos),
    cantidadBebes: String(pasajeros.cantidadBebes),
  })
  return consultarBusqueda<ClaseCabinaDisponibilidad[]>(
    'vuelos/' + vueloId + '/disponibilidad?' + parametros,
    signal,
  )
}
