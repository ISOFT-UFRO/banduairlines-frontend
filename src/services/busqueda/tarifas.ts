import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'
import type { DetalleCotizacion, SeleccionCotizacion, TarifasBusqueda } from '../../types/busqueda/tarifas'
import { consultarBusqueda } from './apiBusqueda'

/** Consulta los packs y precios de un itinerario de uno o dos vuelos (RF-05). */
export function consultarTarifas(vueloIds: number[], pasajeros: PasajerosBusqueda, signal?: AbortSignal) {
  const parametros = new URLSearchParams({
    cantidadAdultos: String(pasajeros.cantidadAdultos),
    cantidadNinos: String(pasajeros.cantidadNinos),
    cantidadBebes: String(pasajeros.cantidadBebes),
  })
  vueloIds.forEach(id => parametros.append('vueloIds', String(id)))
  return consultarBusqueda<TarifasBusqueda>('tarifas?' + parametros, signal)
}

/** Cotiza una selección específica de vuelo, tarifa y clase de cabina (RF-08). */
export function cotizarSeleccion(seleccion: SeleccionCotizacion, signal?: AbortSignal) {
  return consultarBusqueda<DetalleCotizacion>('cotizar', signal, {
    method: 'POST',
    body: JSON.stringify(seleccion),
  })
}
