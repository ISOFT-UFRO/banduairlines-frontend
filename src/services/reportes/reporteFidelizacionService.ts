import type {
  FiltroReporteFidelizacion,
  NivelSocioFiltro,
  PromocionCatalogoApi,
  ReporteFidelizacionResponse,
} from '../../types/reportes/reporteFidelizacion'
import {
  API_BASE_URL,
  construirHeaders,
  manejarErrorHttp,
} from './reporteOperacionalService'
import { ReportesApiError } from './reportes.service'

const URL_FIDELIZACION = `${API_BASE_URL}/api/v1/admin/reportes/fidelizacion`
const URL_PROMOCIONES = `${API_BASE_URL}/api/v1/admin/promociones?activa=true`

export const OPCIONES_NIVEL_SOCIO: { valor: NivelSocioFiltro; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'BASICO', etiqueta: 'Básico' },
  { valor: 'PLATA', etiqueta: 'Plata' },
  { valor: 'ORO', etiqueta: 'Oro' },
]

export async function obtenerPromocionesActivas(token?: string): Promise<PromocionCatalogoApi[]> {
  const response = await fetch(URL_PROMOCIONES, {
    method: 'GET',
    headers: construirHeaders(token),
    credentials: 'omit',
  })
  if (!response.ok) {
    await manejarErrorHttp(response, 'promociones activas')
  }
  const data: unknown = await response.json()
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

  let response: Response
  try {
    response = await fetch(`${URL_FIDELIZACION}?${query.toString()}`, {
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
    await manejarErrorHttp(response, 'reporte de marketing y fidelización')
  }

  return (await response.json()) as ReporteFidelizacionResponse
}
