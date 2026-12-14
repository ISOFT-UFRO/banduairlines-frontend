import type { CriteriosItinerario, Itinerario } from '../types/itinerarios'
import { consultarBusqueda } from './apiBusqueda'

export function buscarItinerarios(criterios: CriteriosItinerario, signal?: AbortSignal) {
  const { origen, destino, fecha, pasajeros } = criterios
  const parametros = new URLSearchParams({
    origen,
    destino,
    fecha,
    cantidadAdultos: String(pasajeros.cantidadAdultos),
    cantidadNinos: String(pasajeros.cantidadNinos),
    cantidadBebes: String(pasajeros.cantidadBebes),
  })
  return consultarBusqueda<Itinerario[]>('itinerarios?' + parametros, signal)
}
