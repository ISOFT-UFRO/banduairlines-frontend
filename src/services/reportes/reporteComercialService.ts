import type {
  FiltroReporteComercial,
  PackTarifarioCatalogoApi,
  ReporteComercialResponse,
} from '../../types/reportes/reporteComercial'
import {
  API_BASE_URL,
  construirHeaders,
  manejarErrorHttp,
} from './reporteOperacionalService'
import { ReportesApiError } from './reportes.service'

const URL_COMERCIAL = `${API_BASE_URL}/api/v1/admin/reportes/comercial`
const URL_PACKS = `${API_BASE_URL}/api/v1/admin/packs?activo=true`

export async function obtenerPacksActivos(token?: string): Promise<PackTarifarioCatalogoApi[]> {
  const response = await fetch(URL_PACKS, {
    method: 'GET',
    headers: construirHeaders(token),
    credentials: 'omit',
  })
  if (!response.ok) {
    await manejarErrorHttp(response, 'packs tarifarios activos')
  }
  const data: unknown = await response.json()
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

  let response: Response
  try {
    response = await fetch(`${URL_COMERCIAL}?${query.toString()}`, {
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
    await manejarErrorHttp(response, 'reporte comercial')
  }

  return (await response.json()) as ReporteComercialResponse
}
