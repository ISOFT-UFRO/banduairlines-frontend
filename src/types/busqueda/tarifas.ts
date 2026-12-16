import type { PasajerosBusqueda, ResumenPasajeros } from './pasajeros'

export type ClaseCabina = 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS'

/** Pack tarifario (PackTarifarioBusquedaResponse). */
export interface PackTarifario {
  id: number
  nombre: string
  descripcion: string | null
  incluyeEquipajeCabina: boolean | null
  piezasBodegaIncluidas: number | null
  kgPorPiezaBodega: number | null
  incluyeSeleccionAsiento: boolean | null
  incluyeEmbarquePrioritario: boolean | null
  permiteCambios: boolean | null
  multiplicadorMillas: number | null
}

/** Precio de un tramo dentro de una tarifa (TramoTarifaResponse). */
export interface TramoTarifa {
  vueloId: number
  codigoVuelo: string
  tarifaId: number
  claseCabina: ClaseCabina
  precioPorPasajero: number
}

/** Pack con su precio para un itinerario completo (TarifaItinerarioResponse). */
export interface TarifaItinerario {
  pack: PackTarifario
  moneda: string
  precioPorPasajero: number
  precioTotalTarifas: number
  tramos: TramoTarifa[]
}

/** Respuesta de GET /api/v1/busqueda/tarifas (TarifasBusquedaResponse). */
export interface TarifasBusqueda {
  vueloIds: number[]
  pasajeros: ResumenPasajeros
  tarifas: TarifaItinerario[]
}

/** Combinación elegida por el usuario para continuar con la compra. */
export interface SeleccionTarifa {
  vueloIds: number[]
  /** Clase de cada tramo, en el mismo orden que vueloIds. */
  clasesCabina: ClaseCabina[]
  tarifa: TarifaItinerario
}

/** Solicitud de cotización para una combinación de vuelo, tarifa y cabina (POST /api/v1/busqueda/cotizar). */
export interface SeleccionCotizacion extends PasajerosBusqueda {
  vueloId: number
  tarifaId: number
  claseCabina: ClaseCabina
}

/** Respuesta de cotización devuelta por POST /api/v1/busqueda/cotizar. */
export interface DetalleCotizacion {
  vueloId: number
  tarifaId: number
  claseCabina: ClaseCabina | string
  subtotalAdultos: number
  subtotalNinos: number
  subtotalBebes: number
  impuestos: number
  precioTotal: number
}
