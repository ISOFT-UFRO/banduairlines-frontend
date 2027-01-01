import type {
  FiltroReporteFidelizacion,
  NivelSocioFiltro,
  PromocionCatalogoApi,
  ReporteFidelizacionResponse,
} from '../../types/reportes/reporteFidelizacion'
import { API_BASE_URL, fetchJsonReporte } from './reportes.service'

const URL_FIDELIZACION = `${API_BASE_URL}/api/v1/admin/reportes/fidelizacion`
const URL_PROMOCIONES = `${API_BASE_URL}/api/v1/admin/promociones?activa=true`

export const OPCIONES_NIVEL_SOCIO: { valor: NivelSocioFiltro; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'BASICO', etiqueta: 'Básico' },
  { valor: 'PLATA', etiqueta: 'Plata' },
  { valor: 'ORO', etiqueta: 'Oro' },
]

export async function obtenerPromocionesActivas(token?: string): Promise<PromocionCatalogoApi[]> {
  const data = await fetchJsonReporte<unknown>(URL_PROMOCIONES, 'promociones activas', token)
  return Array.isArray(data) ? (data as PromocionCatalogoApi[]) : []
}

export async function obtenerReporteFidelizacion(
  filtro: FiltroReporteFidelizacion,
  token?: string,
): Promise<ReporteFidelizacionResponse> {
  const query = new URLSearchParams({
    desde: filtro.desde,
    hasta: filtro.hasta,
  })
  if (filtro.nivelSocio) {
    query.set('nivelSocio', filtro.nivelSocio)
  }
  if (typeof filtro.promocionId === 'number' && filtro.promocionId > 0) {
    query.set('promocionId', String(filtro.promocionId))
  }

  return fetchJsonReporte<ReporteFidelizacionResponse>(
    `${URL_FIDELIZACION}?${query.toString()}`,
    'reporte de marketing y fidelización',
    token,
  )
}
