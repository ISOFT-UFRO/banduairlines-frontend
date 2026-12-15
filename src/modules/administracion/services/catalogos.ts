import { solicitar } from './api'
import type { Pack, DatosPack } from './tarifas'

export const tiposServicio = {
  ASIENTO_PREFERENTE: 'Asiento preferente',
  EQUIPAJE_CABINA: 'Equipaje de cabina',
  EQUIPAJE_BODEGA: 'Equipaje de bodega',
  EMBARQUE_PRIORITARIO: 'Embarque prioritario',
}

export const tiposDescuento = {
  PORCENTAJE: 'Porcentual',
  MONTO_FIJO: 'Monto fijo',
}

export type TipoServicio = keyof typeof tiposServicio
export type TipoDescuento = keyof typeof tiposDescuento

export interface DatosServicio {
  tipo: TipoServicio
  nombre: string
  pesoKg: number | null
  precio: number
}

export interface Servicio extends DatosServicio {
  id: number
  activo: boolean
}

export interface DatosPromocion {
  codigo: string
  tipoDescuento: TipoDescuento
  valor: number
  vigenteDesde: string
  vigenteHasta: string
  usosMaximos: number | null
}

export interface Promocion extends DatosPromocion {
  id: number
  activa: boolean
  usosActuales: number
}

export interface Catalogo<Row extends { id: number }, Input> {
  list: (signal: AbortSignal, active?: boolean) => Promise<Row[]>
  get: (id: number, signal: AbortSignal) => Promise<Row>
  save: (input: Input, id?: number) => Promise<Row>
  setActive: (id: number, active: boolean) => Promise<Row>
  isActive: (row: Row) => boolean
}

function catalog<Row extends { id: number }, Input>(
  resource: string,
  statusParam: string,
  isActive: (row: Row) => boolean,
): Catalogo<Row, Input> {
  const base = '/admin/' + resource

  return {
    list: (signal, active) => solicitar<Row[]>(
      active === undefined ? base : base + '?' + statusParam + '=' + active, { signal },
    ),
    get: (id, signal) => solicitar<Row>(base + '/' + id, { signal }),
    save: (input, id) => solicitar<Row>(id === undefined ? base : base + '/' + id, {
      method: id === undefined ? 'POST' : 'PUT',
      body: JSON.stringify(input),
    }),
    setActive: (id, activo) => solicitar<Row>(base + '/' + id + '/activo', {
      method: 'PATCH',
      body: JSON.stringify({ activo }),
    }),
    isActive,
  }
}

export const extras = catalog<Servicio, DatosServicio>('extras', 'activo', row => row.activo)
export const promociones = catalog<Promocion, DatosPromocion>('promociones', 'activa', row => row.activa)
export const packs = catalog<Pack, DatosPack>('packs', 'activo', row => row.activo)

export const formatoMoneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })

export function fechaHoraLocalActual(): string {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 19)
}

export function fechaCorta(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-')
  return [day, month, year?.slice(-2)].join('/')
}
