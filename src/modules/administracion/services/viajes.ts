import { solicitar } from './api'

interface TramoViaje {
  vueloId: number
  codigoVuelo: string
  origenCodigoIata: string
  origenCiudad: string
  destinoCodigoIata: string
  destinoCiudad: string
  salidaProgramada: string
  llegadaProgramada: string
}

export interface Viaje {
  tipoItinerario: string
  cantidadEscalas: number
  aeropuertoEscalaIata: string | null
  ciudadEscala: string | null
  tiempoEscalaMinutos: number | null
  duracionTotalMinutos: number
  tramos: TramoViaje[]
}

export function buscarViajes(origin: string, destination: string, date: string, signal: AbortSignal) {
  const query = new URLSearchParams({ origen: origin, destino: destination, fecha: date })
  return solicitar<Viaje[]>('/busqueda/itinerarios?' + query, { signal })
}

export function claveViaje(trip: Viaje): string {
  return trip.tramos.map(leg => leg.vueloId).join('.')
}
