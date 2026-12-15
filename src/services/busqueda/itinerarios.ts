import type { CriteriosItinerario, Itinerario } from '../../types/busqueda/itinerarios'
import { consultarBusqueda, servicioNoDisponible } from './apiBusqueda'

export async function buscarItinerarios(criterios: CriteriosItinerario, signal?: AbortSignal) {
  const { origen, destino, fecha, pasajeros } = criterios
  const parametros = new URLSearchParams({
    origen,
    destino,
    fecha,
    cantidadAdultos: String(pasajeros.cantidadAdultos),
    cantidadNinos: String(pasajeros.cantidadNinos),
    cantidadBebes: String(pasajeros.cantidadBebes),
  })
  const respuesta = await consultarBusqueda<{ itinerarios: Itinerario[] }>('itinerario?' + parametros, signal)
  if (!Array.isArray(respuesta?.itinerarios)) throw new Error(servicioNoDisponible)
  return respuesta.itinerarios
}
