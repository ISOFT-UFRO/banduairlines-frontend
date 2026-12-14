import type { ClaseCabinaDisponibilidad } from '../types/disponibilidad'
import type { PasajerosItinerario } from '../types/itinerarios'
import { consultarBusqueda } from './apiBusqueda'

export function obtenerDisponibilidad(vueloId: number, pasajeros: PasajerosItinerario, signal?: AbortSignal) {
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
