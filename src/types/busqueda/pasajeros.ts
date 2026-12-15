/** Cantidades de pasajeros que acepta la búsqueda (PasajerosBusquedaRequest). */
export interface PasajerosBusqueda {
  cantidadAdultos: number
  cantidadNinos: number
  cantidadBebes: number
}

/** Resumen de pasajeros que devuelve la búsqueda (ResumenPasajerosResponse). */
export interface ResumenPasajeros extends PasajerosBusqueda {
  totalPasajeros: number
  asientosNecesarios: number
}

export type TipoPasajero = 'ADULTO' | 'NINO' | 'BEBE'
