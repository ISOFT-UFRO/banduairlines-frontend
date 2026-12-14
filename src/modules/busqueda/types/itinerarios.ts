export interface PasajerosItinerario {
  cantidadAdultos: number
  cantidadNinos: number
  cantidadBebes: number
}

export interface CriteriosItinerario {
  origen: string // IATA, 3 letras (ej: SCL)
  destino: string // IATA, 3 letras
  fecha: string // AAAA-MM-DD
  pasajeros: PasajerosItinerario
}

export type ClaseCabina = 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS'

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

export interface PackTarifario {
  id: number
  nombre: string
  descripcion: string | null
  incluyeEquipajeCabina: boolean
  piezasBodegaIncluidas: number
  kgPorPiezaBodega: number | null
  incluyeSeleccionAsiento: boolean
  incluyeEmbarquePrioritario: boolean
  permiteCambios: boolean
  multiplicadorMillas: number
}

export interface TramoTarifa {
  vueloId: number
  codigoVuelo: string
  tarifaId: number
  claseCabina: ClaseCabina
  precioPorPasajero: number
}

export interface TarifaItinerario {
  pack: PackTarifario
  moneda: string
  precioPorPasajero: number
  precioTotalTarifas: number 
  tramos: TramoTarifa[]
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
