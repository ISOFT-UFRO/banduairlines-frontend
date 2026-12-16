import { solicitar } from './api'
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

export const estadosAeronave: Record<Aeronave['estado'], string> = {
  ACTIVA: 'Activa',
  MANTENIMIENTO: 'En mantenimiento',
  RETIRADA: 'Retirada',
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

export function actualizarAeronave(id: number, matricula: string, modelo: string) {
  return solicitar<Aeronave>('/admin/aeronaves/' + id, {
    method: 'PUT',
    body: JSON.stringify({ matricula, modelo }),
  })
}

export function cambiarEstadoAeronave(id: number, activo: boolean) {
  return solicitar<Aeronave>('/admin/aeronaves/' + id + '/estado', {
    method: 'PATCH',
    body: JSON.stringify({ activo }),
  })
}

export function eliminarAeronave(id: number) {
  return solicitar<void>('/admin/aeronaves/' + id, { method: 'DELETE' })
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

export function actualizarAsiento(id: number, seat: DatosAsiento) {
  return solicitar<Asiento>('/admin/asientos/' + id, { method: 'PUT', body: JSON.stringify(seat) })
}

export function eliminarAsiento(id: number) {
  return solicitar<void>('/admin/asientos/' + id, { method: 'DELETE' })
}

export function codigoAsiento(seat: DatosAsiento) {
  return seat.fila + seat.letra
}

export function contarAsientosPorCabina(seats: readonly DatosAsiento[]) {
  const counts = new Map<ClaseCabina, number>()
  for (const seat of seats) counts.set(seat.claseCabina, (counts.get(seat.claseCabina) ?? 0) + 1)
  return counts
}
