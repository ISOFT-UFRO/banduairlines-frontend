import type {
  ClaseCabinaOperacional,
  FiltroReporteOperacional,
  PeriodoOperacional,
  ReporteOperacionalResponse,
  RutaCatalogoApi,
} from '../../types/reportes/reporteOperacional'
import { fechaLocal } from '../../utils/reportes/fechas'
import { ReportesApiError } from './reportes.service'

export const API_BASE_URL = (
  import.meta.env.DEV
    ? ''
    : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim()
).replace(/\/+$/, '')

const URL_OPERACIONAL = `${API_BASE_URL}/api/v1/admin/reportes/operacional`
const URL_RUTAS = `${API_BASE_URL}/api/v1/admin/rutas/todas?activa=true`

export const OPCIONES_CLASE: { valor: ClaseCabinaOperacional; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todas las clases' },
  { valor: 'ECONOMY', etiqueta: 'Economy' },
  { valor: 'PREMIUM_ECONOMY', etiqueta: 'Premium Economy' },
  { valor: 'BUSINESS', etiqueta: 'Business' },
]

export function calcularRangoPeriodo(periodo: PeriodoOperacional, referencia = new Date()) {
  const dias = periodo === '30d' ? 30 : periodo === '14d' ? 14 : 7
  const hastaDate = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate())
  const desdeDate = new Date(hastaDate)
  desdeDate.setDate(hastaDate.getDate() - (dias - 1))
  return {
    desde: fechaLocal(desdeDate),
    hasta: fechaLocal(hastaDate),
  }
}

export function construirHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`
  }
  return headers
}

async function extraerMensajeError(response: Response): Promise<string | null> {
  try {
    const tipo = response.headers.get('content-type') ?? ''
    if (!/json/i.test(tipo)) return null
    const data = (await response.json()) as { message?: unknown; error?: unknown } | null
    if (data && typeof data.message === 'string' && data.message.trim()) return data.message.trim()
    if (data && typeof data.error === 'string' && data.error.trim()) return data.error.trim()
  } catch {
    // Sin cuerpo JSON legible
  }
  return null
}

export async function manejarErrorHttp(response: Response, contexto: string): Promise<never> {
  const detalle = await extraerMensajeError(response)
  switch (response.status) {
    case 400:
      throw new ReportesApiError(detalle ?? 'Los filtros operacionales ingresados no son válidos.', 400)
    case 401:
      throw new ReportesApiError('La sesión no es válida o ha expirado.', 401)
    case 403:
      throw new ReportesApiError('No tienes permisos para consultar el reporte operacional.', 403)
    case 404:
      throw new ReportesApiError(`El endpoint de ${contexto} no está disponible.`, 404)
    default:
      throw new ReportesApiError(
        detalle ? `HTTP ${response.status}: ${detalle}` : `El servidor respondió HTTP ${response.status}.`,
        response.status,
      )
  }
}

export async function obtenerRutasActivas(token?: string): Promise<RutaCatalogoApi[]> {
  const response = await fetch(URL_RUTAS, {
    method: 'GET',
    headers: construirHeaders(token),
    credentials: 'omit',
  })
  if (!response.ok) {
    await manejarErrorHttp(response, 'rutas activas')
  }
  const data: unknown = await response.json()
  return Array.isArray(data) ? (data as RutaCatalogoApi[]) : []
}

export async function obtenerReporteOperacional(
  filtro: FiltroReporteOperacional,
  token?: string,
): Promise<ReporteOperacionalResponse> {
  const query = new URLSearchParams({
    desde: filtro.desde,
    hasta: filtro.hasta,
  })
  if (typeof filtro.rutaId === 'number' && filtro.rutaId > 0) {
    query.set('rutaId', String(filtro.rutaId))
  }
  if (filtro.claseCabina) {
    query.set('claseCabina', filtro.claseCabina)
  }

  let response: Response
  try {
    response = await fetch(`${URL_OPERACIONAL}?${query.toString()}`, {
      method: 'GET',
      headers: construirHeaders(token),
      credentials: 'omit',
    })
  } catch {
    throw new ReportesApiError(
      'No se pudo conectar con el backend. Comprueba la red y la configuración CORS.',
      0,
    )
  }

  if (!response.ok) {
    await manejarErrorHttp(response, 'reporte operacional')
  }

  return (await response.json()) as ReporteOperacionalResponse
}
