import type { ClaseCabina } from './tarifas'

export interface DatosProgramacion {
  codigoVuelo: string
  rutaId: number
  aeronaveId: number
  salidaProgramada: string
  llegadaProgramada: string
}

export interface VueloProgramado extends DatosProgramacion {
  id: number
  origenCodigoIata: string
  destinoCodigoIata: string
  aeronaveMatricula: string
  aeronaveModelo: string
  duracionMinutos: number
  estado: string
}

export interface RutaAdmin {
  id: number
  origenCodigoIata: string
  origenCiudad: string
  destinoCodigoIata: string
  destinoCiudad: string
  duracionMin: number | null
  activa: boolean
}

export interface AeronaveAdmin {
  id: number
  matricula: string
  modelo: string
  estado: 'ACTIVA' | 'MANTENIMIENTO' | 'RETIRADA'
  totalAsientos: number
}

export interface AeropuertoAdmin {
  id: number
  codigoIata: string
  ciudad: string
}

export interface VueloEncontrado {
  id: number
  codigoVuelo: string
  origen: { codigoIata: string, ciudad: string }
  destino: { codigoIata: string, ciudad: string }
  salidaProgramada: string
  llegadaProgramada: string
  estado: string
}

export interface BorradorProgramacion {
  codigoVuelo: string
  rutaId: number | ''
  aeronaveId: number | ''
  salida: string
  llegada: string
}

export interface CapacidadCabinaItem {
  claseCabina: ClaseCabina
  capacidad: number
}

export interface ConfigurarCabinasRequest {
  cabinas: CapacidadCabinaItem[]
}

export interface ConfiguracionCabinasResponse {
  vueloId: number
  mensaje: string
  cabinas: CapacidadCabinaItem[]
}

export interface AsientoAeronaveAdmin {
  id: number
  aeronaveId: number
  fila: number
  letra: string
  claseCabina: ClaseCabina
  esPreferente: boolean
}

export interface CabinaBorrador {
  claseCabina: ClaseCabina
  habilitada: boolean
  capacidad: number
}
