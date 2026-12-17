import { solicitar } from './api'
import { packs } from './catalogos'
import type { Aeropuerto } from './rutas'

export const clasesCabina = {
  ECONOMY: 'Economy',
  PREMIUM_ECONOMY: 'Premium Economy',
  BUSINESS: 'Business',
}

export type ClaseCabina = keyof typeof clasesCabina

export function interpretarClaseCabina(value: unknown): ClaseCabina | '' {
  return typeof value === 'string' && Object.hasOwn(clasesCabina, value) ? value as ClaseCabina : ''
}

export interface DatosEquipaje {
  incluyeEquipajeCabina: boolean
  piezasBodegaIncluidas: number
  kgPorPiezaBodega: number
}

export interface DatosPack {
  nombre: string
  descripcion: string | null
  incluyeSeleccionAsiento: boolean
  incluyeEmbarquePrioritario: boolean
  permiteCambios: boolean
  multiplicadorMillas: number
}

export interface Pack extends DatosPack, DatosEquipaje {
  id: number
  activo: boolean
}

export interface EquipajePack extends DatosEquipaje {
  packId: number
  nombrePack: string
}

export interface DatosTarifa {
  claseCabina: ClaseCabina
  packId: number
  precio: number
}

export interface Tarifa extends DatosTarifa {
  id: number
  vueloId: number
  nombrePack: string
  packActivo: boolean
  moneda: string
}

export interface SeleccionVuelo {
  id: number
  code?: string
}

export interface VueloBusqueda {
  id: number
  codigoVuelo: string
  origen: Aeropuerto
  destino: Aeropuerto
  salidaProgramada: string
  llegadaProgramada: string
  estado: string
  aeronaveMatricula?: string
}

export function validarId(value: unknown): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d+$/.test(value))) return undefined
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : undefined
}

export function vueloDesdeConsulta(id: unknown, code: unknown): SeleccionVuelo | undefined {
  const parsed = validarId(id)
  if (parsed === undefined) return undefined
  return { id: parsed, code: typeof code === 'string' && code.trim() ? code : undefined }
}

export function consultaVuelo(flight?: SeleccionVuelo): Record<string, string> {
  if (!flight) return {}
  return { vuelo: String(flight.id), ...(flight.code ? { codigo: flight.code } : {}) }
}

export function consultaContextoTarifa(query: Record<string, unknown>): Record<string, string> {
  const cabin = interpretarClaseCabina(query.clase)
  return { ...consultaVuelo(vueloDesdeConsulta(query.vuelo, query.codigo)), ...(cabin ? { clase: cabin } : {}) }
}

export function etiquetaVuelo(flight: SeleccionVuelo): string {
  return flight.code || 'Vuelo #' + flight.id
}

export function buscarVuelos(origenId: number, destinoId: number, fecha: string, signal: AbortSignal) {
  const query = new URLSearchParams({ origenId: String(origenId), destinoId: String(destinoId), fecha })
  return solicitar<VueloBusqueda[]>('/busqueda/vuelos/buscar?' + query, { signal })
}

export const listarPacks = packs.list

export function obtenerEquipaje(pack: number, signal: AbortSignal) {
  return solicitar<EquipajePack>('/admin/packs/' + pack + '/equipaje', { signal })
}

export function guardarEquipaje(pack: number, body: DatosEquipaje) {
  return solicitar<EquipajePack>('/admin/packs/' + pack + '/equipaje', {
    method: 'PUT', body: JSON.stringify(body),
  })
}

const rutaTarifas = (flight: number) => '/admin/vuelos/' + flight + '/tarifas'

export function listarTarifas(flight: number, cabin: ClaseCabina | '', signal: AbortSignal) {
  const query = cabin ? '?claseCabina=' + cabin : ''
  return solicitar<Tarifa[]>(rutaTarifas(flight) + query, { signal })
}

export function obtenerTarifa(flight: number, id: number, signal: AbortSignal) {
  return solicitar<Tarifa>(rutaTarifas(flight) + '/' + id, { signal })
}

export function crearTarifa(flight: number, body: DatosTarifa) {
  return solicitar<Tarifa>(rutaTarifas(flight), { method: 'POST', body: JSON.stringify(body) })
}

export function actualizarPrecioTarifa(flight: number, id: number, precio: number) {
  return solicitar<Tarifa>(rutaTarifas(flight) + '/' + id + '/precio', {
    method: 'PUT', body: JSON.stringify({ precio }),
  })
}

export function eliminarTarifa(flight: number, id: number) {
  return solicitar<void>(rutaTarifas(flight) + '/' + id, { method: 'DELETE' })
}
