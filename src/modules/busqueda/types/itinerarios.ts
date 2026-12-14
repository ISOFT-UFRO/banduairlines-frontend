import type { PasajerosBusqueda } from './pasajeros'
import type { TarifaItinerario } from './tarifas'

export type { TarifaItinerario } from './tarifas'

export interface CriteriosItinerario {
  origen: string // IATA, 3 letras (ej: SCL)
  destino: string // IATA, 3 letras
  fecha: string // AAAA-MM-DD
  pasajeros: PasajerosBusqueda
}

export interface TramoItinerario {
  vueloId: number
  codigoVuelo: string
  origenCodigoIata: string
  origenCiudad: string
  origenNombre: string
  destinoCodigoIata: string
  destinoCiudad: string
  destinoNombre: string
  salidaProgramada: string
  llegadaProgramada: string
  duracionMinutos: number
  aeronaveModelo: string | null
  estadoVuelo: string
}

export interface Itinerario {
  tipoItinerario: 'DIRECTO' | 'CON_CONEXION'
  cantidadEscalas: number
  aeropuertoEscalaIata: string | null
  ciudadEscala: string | null
  tiempoEscalaMinutos: number | null
  horarioSalida: string
  horarioLlegada: string
  duracionTotalMinutos: number
  tramos: TramoItinerario[]
  tarifas: TarifaItinerario[]
}
