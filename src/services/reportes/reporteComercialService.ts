import type {
  FiltroReporteComercial,
  PackTarifarioCatalogoApi,
  ReporteComercialResponse,
} from '../../types/reportes/reporteComercial'
import { API_BASE_URL, fetchJsonReporte } from './reportes.service'

const URL_COMERCIAL = `${API_BASE_URL}/api/v1/admin/reportes/comercial`
const URL_PACKS = `${API_BASE_URL}/api/v1/admin/packs?activo=true`

export async function obtenerPacksActivos(token?: string): Promise<PackTarifarioCatalogoApi[]> {
  const data = await fetchJsonReporte<unknown>(URL_PACKS, 'packs tarifarios activos', token)
  return Array.isArray(data) ? (data as PackTarifarioCatalogoApi[]) : []
}

export async function obtenerReporteComercial(
  filtro: FiltroReporteComercial,
  token?: string,
): Promise<ReporteComercialResponse> {
  const query = new URLSearchParams({
    desde: filtro.desde,
    hasta: filtro.hasta,
  })
  if (typeof filtro.rutaId === 'number' && filtro.rutaId > 0) {
    query.set('rutaId', String(filtro.rutaId))
  }
  if (typeof filtro.packTarifarioId === 'number' && filtro.packTarifarioId > 0) {
    query.set('packTarifarioId', String(filtro.packTarifarioId))
  }

  return fetchJsonReporte<ReporteComercialResponse>(
    `${URL_COMERCIAL}?${query.toString()}`,
    'reporte comercial',
    token,
  )
}
