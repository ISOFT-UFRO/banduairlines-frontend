import type { ClaseCabina } from './tarifas'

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
