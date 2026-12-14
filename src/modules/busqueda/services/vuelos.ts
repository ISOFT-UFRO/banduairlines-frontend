import { consultarBusqueda, servicioNoDisponible } from './apiBusqueda'

export interface Aeropuerto {
  id: number
  codigoIata: string
  nombre: string
  ciudad: string
}

export async function listarAeropuertos(signal?: AbortSignal) {
  const aeropuertos = await consultarBusqueda<Aeropuerto[]>('aeropuertos', signal)
  if (!Array.isArray(aeropuertos)) throw new Error(servicioNoDisponible)
  return aeropuertos
}
