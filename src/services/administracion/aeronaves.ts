import { shallowRef, watch } from 'vue'
import { sesionAdministracion, ErrorApi, solicitar } from './api'
import type { ClaseCabina } from './tarifas'

export interface Aeronave {
  id: number
  matricula: string
  modelo: string
  estado: 'ACTIVA' | 'MANTENIMIENTO' | 'RETIRADA'
  totalAsientos: number
}

export interface DatosAsiento {
  fila: number
  letra: string
  claseCabina: ClaseCabina
  esPreferente: boolean
}

export interface Asiento extends DatosAsiento {
  id: number
  aeronaveId: number
}

export const aeronavesConocidas = shallowRef<Aeronave[]>([])
const claveAeronavesRecientes = 'bandu.admin.recentAircraft'
const limiteAeronavesRecientes = 30

watch(sesionAdministracion, () => { aeronavesConocidas.value = [] }, { flush: 'sync' })

function idsRecientes(): number[] {
  try {
    const values: unknown = JSON.parse(sessionStorage.getItem(claveAeronavesRecientes) ?? '[]')
    return Array.isArray(values)
      ? [...new Set(values.filter((id): id is number => Number.isSafeInteger(id) && id > 0))].slice(0, limiteAeronavesRecientes)
      : []
  } catch {
    return []
  }
}

function guardarIdsRecientes(ids: number[]) {
  try {
    sessionStorage.setItem(claveAeronavesRecientes, JSON.stringify(ids.slice(0, limiteAeronavesRecientes)))
  } catch {
    // Las consultas de esta pestaña siguen disponibles en memoria.
  }
}

export function recordarAeronave(aircraft: Aeronave, rememberId = true) {
  if (!sesionAdministracion.value) return
  aeronavesConocidas.value = [
    ...aeronavesConocidas.value.filter(item => item.id !== aircraft.id),
    aircraft,
  ].sort((left, right) => left.matricula.localeCompare(right.matricula, 'es-CL'))
  if (rememberId) guardarIdsRecientes([aircraft.id, ...idsRecientes().filter(id => id !== aircraft.id)])
}

export async function recuperarAeronavesRecientes(signal: AbortSignal) {
  await Promise.resolve()
  signal.throwIfAborted()
  const current = new Set(aeronavesConocidas.value.map(aircraft => aircraft.id))
  const missing = new Set<number>()
  const results = await Promise.allSettled(idsRecientes().filter(id => !current.has(id)).map(async id => {
    try {
      const aircraft = await obtenerAeronave(id, signal)
      if (!signal.aborted) recordarAeronave(aircraft, false)
    } catch (error) {
      if (error instanceof ErrorApi && error.status === 404) missing.add(id)
      else throw error
    }
  }))
  if (signal.aborted) return
  if (missing.size) guardarIdsRecientes(idsRecientes().filter(id => !missing.has(id)))
  const failure = results.find(result => result.status === 'rejected')
  if (failure) throw failure.reason
}

export function listarAeronaves(signal: AbortSignal) {
  return solicitar<Aeronave[]>('/admin/aeronaves', { signal })
}

export function obtenerAeronave(id: number, signal: AbortSignal) {
  return solicitar<Aeronave>('/admin/aeronaves/' + id, { signal })
}

export function crearAeronave(matricula: string, modelo: string, asientos: DatosAsiento[]) {
  return solicitar<Aeronave>('/admin/aeronaves', {
    method: 'POST',
    body: JSON.stringify({ matricula, modelo, asientos }),
  })
}

export function listarAsientos(aircraftId: number, signal: AbortSignal) {
  return solicitar<Asiento[]>('/admin/asientos/aeronave/' + aircraftId, { signal })
}

export function crearAsiento(aircraftId: number, seat: DatosAsiento) {
  const params = new URLSearchParams({
    aeronaveId: String(aircraftId),
    fila: String(seat.fila),
    letra: seat.letra,
    claseCabina: seat.claseCabina,
    esPreferente: String(seat.esPreferente),
  })
  return solicitar<Asiento>('/admin/asientos?' + params, { method: 'POST' })
}

export function codigoAsiento(seat: DatosAsiento) {
  return seat.fila + seat.letra
}

export function contarAsientosPorCabina(seats: readonly DatosAsiento[]) {
  const counts = new Map<ClaseCabina, number>()
  for (const seat of seats) counts.set(seat.claseCabina, (counts.get(seat.claseCabina) ?? 0) + 1)
  return counts
}
