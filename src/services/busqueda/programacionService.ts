import { obtenerCredencial } from '../../utils/busqueda/autenticacionAdmin'
import type { ClaseCabinaDisponibilidad } from '../../types/busqueda/disponibilidad'
import type {
  AeronaveAdmin,
  AeropuertoAdmin,
  AsientoAeronaveAdmin,
  CapacidadCabinaItem,
  ConfiguracionCabinasResponse,
  DatosProgramacion,
  RutaAdmin,
  VueloEncontrado,
  VueloProgramado,
} from '../../types/busqueda/programacion'

// En desarrollo se usan rutas relativas: el proxy de Vite reenvía /api/v1 al backend y evita CORS.
const apiUrl = (import.meta.env.DEV ? '' : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim())
  .replace(/\/+$/, '')
const servicioNoDisponible = 'El servicio no está disponible. Intenta nuevamente.'

async function solicitar<T>(ruta: string, init: RequestInit = {}, conCredencial = true): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')
  if (conCredencial) headers.set('Authorization', 'Bearer ' + await obtenerCredencial())

  const respuesta = await fetch(apiUrl + '/api/v1' + ruta, { ...init, headers, redirect: 'error' })
  if (!respuesta.ok) {
    if (respuesta.status === 401) throw new Error('Tu sesión expiró. Inicia sesión nuevamente.')
    if (respuesta.status === 403) throw new Error('Tu cuenta no tiene permiso para administrar vuelos.')
    if (respuesta.status >= 400 && respuesta.status < 500) {
      const error = await respuesta.json().catch(() => null)
      if (typeof error?.message === 'string' && error.message.trim()) throw new Error(error.message)
    }
    throw new Error(servicioNoDisponible)
  }
  return respuesta.json().catch(() => { throw new Error(servicioNoDisponible) })
}

export function listarRutasActivas(signal?: AbortSignal) {
  return solicitar<RutaAdmin[]>('/admin/rutas/todas?activa=true', { signal })
}

export function consultarAeronave(id: number, signal?: AbortSignal) {
  return solicitar<AeronaveAdmin>('/admin/aeronaves/' + id, { signal })
}

export function programarVuelo(datos: DatosProgramacion) {
  return solicitar<VueloProgramado>('/busqueda/vuelos', { method: 'POST', body: JSON.stringify(datos) })
}

export function modificarVuelo(id: number, datos: DatosProgramacion) {
  return solicitar<VueloProgramado>('/busqueda/vuelos/' + id, { method: 'PUT', body: JSON.stringify(datos) })
}

export function listarAeropuertos(signal?: AbortSignal) {
  return solicitar<AeropuertoAdmin[]>('/busqueda/aeropuertos', { signal }, false)
}

export function buscarVuelosProgramados(origenId: number, destinoId: number, fecha: string, signal?: AbortSignal) {
  const parametros = new URLSearchParams({ origenId: String(origenId), destinoId: String(destinoId), fecha })
  return solicitar<VueloEncontrado[]>('/busqueda/vuelos/buscar?' + parametros, { signal }, false)
}

export function listarAsientosAeronave(aeronaveId: number, signal?: AbortSignal) {
  return solicitar<AsientoAeronaveAdmin[]>('/admin/asientos/aeronave/' + aeronaveId, { signal })
}

export function obtenerDisponibilidadVuelo(vueloId: number, signal?: AbortSignal) {
  return solicitar<ClaseCabinaDisponibilidad[]>(
    '/busqueda/vuelos/' + vueloId + '/disponibilidad?cantidadAdultos=1&cantidadNinos=0&cantidadBebes=0',
    { signal },
    false,
  )
}

export function configurarCabinasVuelo(vueloId: number, cabinas: CapacidadCabinaItem[]) {
  return solicitar<ConfiguracionCabinasResponse>('/admin/vuelos/' + vueloId + '/cabinas', {
    method: 'PUT',
    body: JSON.stringify({ cabinas }),
  })
}
