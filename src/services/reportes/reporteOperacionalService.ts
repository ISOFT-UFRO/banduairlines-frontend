import type {
  ClaseCabinaOperacional,
  FiltroReporteOperacional,
  PeriodoOperacional,
  ReporteOperacionalResponse,
  RutaCatalogoApi,
} from '../../types/reportes/reporteOperacional'
import { fechaLocal } from '../../utils/reportes/fechas'
import { API_BASE_URL, fetchJsonReporte } from './reportes.service'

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

export async function obtenerRutasActivas(token?: string): Promise<RutaCatalogoApi[]> {
  const data = await fetchJsonReporte<unknown>(URL_RUTAS, 'rutas activas', token)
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

  return fetchJsonReporte<ReporteOperacionalResponse>(
    `${URL_OPERACIONAL}?${query.toString()}`,
    'reporte operacional',
    token,
  )
}
