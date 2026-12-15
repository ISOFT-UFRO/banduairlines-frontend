import { shallowRef, watch } from 'vue'
import { sesionAdministracion, solicitar } from './api'
import { validarId } from './tarifas'
import type { ClaseCabina, VueloBusqueda } from './tarifas'

export const estadosVuelo: Record<string, string> = {
  PROGRAMADO: 'Programado',
  EMBARCANDO: 'Embarcando',
  DESPEGADO: 'Despegado',
  EN_VUELO: 'En vuelo',
  ATERRIZADO: 'Aterrizado',
  RETRASADO: 'Retrasado',
  CANCELADO: 'Cancelado',
}

export interface CriteriosVuelo {
  origin: number
  destination: number
  date: string
}

export interface DatosVuelo {
  codigoVuelo: string
  rutaId: number
  aeronaveId: number
  salidaProgramada: string
  llegadaProgramada: string
}

export interface VueloProgramado extends DatosVuelo {
  id: number
  origenCodigoIata: string
  destinoCodigoIata: string
  aeronaveMatricula: string
  aeronaveModelo: string
  duracionMinutos: number
  estado: string
}

export interface BorradorVuelo {
  code: string
  route: number | ''
  aircraft: number | ''
  departureDate: string
  departureTime: string
  arrivalDate: string
  arrivalTime: string
}

interface Disponibilidad {
  codigoVuelo: string
  claseCabina: ClaseCabina
  capacidadTotal: number
  disponible: boolean
}

export interface FilaVuelo {
  id: number
  code: string
  origin: string
  destination: string
  departure: string
  arrival: string
  state: string
  registration?: string
}

export const vuelosProgramados = shallowRef<VueloProgramado[]>([])
export const borradorVuelo = shallowRef<BorradorVuelo>()

watch(sesionAdministracion, () => {
  vuelosProgramados.value = []
  borradorVuelo.value = undefined
}, { flush: 'sync' })

export function guardarVuelo(input: DatosVuelo, id?: number) {
  return solicitar<VueloProgramado>('/busqueda/vuelos' + (id ? '/' + id : ''), {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(input),
  })
}

export function recordarVueloProgramado(flight: VueloProgramado) {
  vuelosProgramados.value = [
    flight, ...vuelosProgramados.value.filter(item => item.id !== flight.id),
  ]
}

export function obtenerDisponibilidad(id: number, signal: AbortSignal) {
  return solicitar<Disponibilidad[]>('/busqueda/vuelos/' + id + '/disponibilidad', { signal })
}

export function filaProgramacion(item: VueloProgramado): FilaVuelo {
  return {
    id: item.id, code: item.codigoVuelo, origin: item.origenCodigoIata, destination: item.destinoCodigoIata,
    departure: item.salidaProgramada, arrival: item.llegadaProgramada,
    state: item.estado, registration: item.aeronaveMatricula,
  }
}

export function filaBusqueda(item: VueloBusqueda, registration?: string): FilaVuelo {
  return {
    id: item.id, code: item.codigoVuelo, origin: item.origen.codigoIata, destination: item.destino.codigoIata,
    departure: item.salidaProgramada, arrival: item.llegadaProgramada,
    state: item.estado, registration: registration ?? item.aeronaveMatricula,
  }
}

export function consultaCriterios(criteria?: CriteriosVuelo): Record<string, string> {
  return criteria
    ? { origen: String(criteria.origin), destino: String(criteria.destination), fecha: criteria.date }
    : {}
}

export function interpretarCriterios(query: Record<string, unknown>): CriteriosVuelo | undefined {
  const origin = validarId(query.origen)
  const destination = validarId(query.destino)
  const date = query.fecha
  if (!origin || !destination || origin === destination || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return
  return { origin, destination, date }
}

export function fechaVuelo(value?: string, year = true): string {
  if (!value) return '—'
  const [y, m, d] = value.slice(0, 10).split('-')
  return d + '/' + m + (year ? '/' + y : '') + ' · ' + value.slice(11, 16)
}

export function estadoVuelo(value?: string): string {
  return value ? (estadosVuelo[value] ?? value) : '—'
}
