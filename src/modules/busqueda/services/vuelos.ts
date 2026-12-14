import type { PasajerosBusqueda } from '../types/pasajeros'

export interface Aeropuerto {
  id: number
  codigoIata: string
  nombre: string
  ciudad: string
}

export const cabinas = {
  ECONOMY: 'Economy',
  PREMIUM_ECONOMY: 'Premium Economy',
  BUSINESS: 'Business',
} as const
export type Cabina = keyof typeof cabinas

export interface Pack {
  nombre: string
  incluyeEquipajeCabina: boolean
  piezasBodegaIncluidas: number
  kgPorPiezaBodega: number
  incluyeSeleccionAsiento: boolean
  incluyeEmbarquePrioritario: boolean
  permiteCambios: boolean
}

export interface Tarifa {
  pack: Pack
  precioPorPasajero: number
  precioTotalTarifas: number
  tramos: { claseCabina: Cabina }[]
}

export interface Itinerario {
  tramos: {
    vueloId: number
    codigoVuelo: string
    origenCodigoIata: string
    destinoCodigoIata: string
    salidaProgramada: string
    llegadaProgramada: string
  }[]
  tarifas: Tarifa[]
  cantidadEscalas: number
  aeropuertoEscalaIata: string | null
  horarioSalida: string
  horarioLlegada: string
  duracionTotalMinutos: number
}

interface CriteriosVuelo {
  origen: string
  destino: string
  fecha: string
  pasajeros: PasajerosBusqueda
}

const servicioNoDisponible = 'El servicio de vuelos no está disponible. Intenta nuevamente.'

async function consultar<T>(ruta: string, signal?: AbortSignal): Promise<T> {
  const respuesta = await fetch('/api/v1/busqueda/' + ruta, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!respuesta.ok) {
    if (respuesta.status >= 400 && respuesta.status < 500) {
      const error = await respuesta.json().catch(() => null)
      if (typeof error?.message === 'string' && error.message.trim()) {
        throw new Error(error.message)
      }
    }
    throw new Error(servicioNoDisponible)
  }
  if (!respuesta.headers.get('content-type')?.includes('application/json')) {
    throw new Error(servicioNoDisponible)
  }
  return respuesta.json().catch(() => { throw new Error(servicioNoDisponible) })
}

export async function listarAeropuertos(signal?: AbortSignal) {
  const aeropuertos = await consultar<Aeropuerto[]>('aeropuertos', signal)
  if (!Array.isArray(aeropuertos)) throw new Error(servicioNoDisponible)
  return aeropuertos
}

export async function buscarAlternativas(criterios: CriteriosVuelo, signal?: AbortSignal) {
  const { origen, destino, fecha, pasajeros } = criterios
  const parametros = new URLSearchParams({
    origen, destino, fecha,
    cantidadAdultos: String(pasajeros.cantidadAdultos),
    cantidadNinos: String(pasajeros.cantidadNinos),
    cantidadBebes: String(pasajeros.cantidadBebes),
  })
  const respuesta = await consultar<{ itinerarios: Itinerario[] }>('itinerario?' + parametros, signal)
  if (!Array.isArray(respuesta?.itinerarios)) throw new Error(servicioNoDisponible)
  return respuesta.itinerarios
}
