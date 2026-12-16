import { shallowRef, watch } from 'vue'
import { sesionAdministracion, solicitar } from './api'
import { validarId } from './tarifas'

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

export const borradorVuelo = shallowRef<BorradorVuelo>()

watch(sesionAdministracion, () => {
  borradorVuelo.value = undefined
}, { flush: 'sync' })

export function listarVuelos(signal: AbortSignal) {
  return solicitar<VueloProgramado[]>('/admin/vuelos', { signal })
}

export function obtenerVuelo(id: number, signal: AbortSignal) {
  return solicitar<VueloProgramado>('/admin/vuelos/' + id, { signal })
}

export function guardarVuelo(input: DatosVuelo, id?: number) {
  return solicitar<VueloProgramado>('/busqueda/vuelos' + (id ? '/' + id : ''), {
    method: id ? 'PUT' : 'POST',
    body: JSON.stringify(input),
  })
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

// Un vuelo aterrizado o cancelado ya no admite cambios de programación.
export function vueloFinalizado(flight: VueloProgramado): boolean {
  return flight.estado === 'ATERRIZADO' || flight.estado === 'CANCELADO'
}

export function estadoVuelo(value?: string): string {
  return value ? (estadosVuelo[value] ?? value) : '—'
}
