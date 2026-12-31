import type {
  EstadoPagoFiltro,
  FiltroReporteFinanciero,
  ReporteFinancieroResponse,
} from '../../types/reportes/reporteFinanciero'
import {
  API_BASE_URL,
  construirHeaders,
  manejarErrorHttp,
} from './reporteOperacionalService'
import { ReportesApiError } from './reportes.service'

const URL_FINANCIERO = `${API_BASE_URL}/api/v1/admin/reportes/financiero`

export const OPCIONES_ESTADO_PAGO: { valor: EstadoPagoFiltro; etiqueta: string }[] = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'PAGADO', etiqueta: 'Pagado' },
  { valor: 'PENDIENTE', etiqueta: 'Pendiente' },
  { valor: 'RECHAZADO', etiqueta: 'Rechazado' },
]

export async function obtenerReporteFinanciero(
  filtro: FiltroReporteFinanciero,
  token?: string,
): Promise<ReporteFinancieroResponse> {
  const query = new URLSearchParams({
    desde: filtro.desde,
    hasta: filtro.hasta,
  })
  if (filtro.pasarela?.trim()) {
    query.set('pasarela', filtro.pasarela.trim())
  }
  if (filtro.estadoPago) {
    query.set('estadoPago', filtro.estadoPago)
  }

  let response: Response
  try {
    response = await fetch(`${URL_FINANCIERO}?${query.toString()}`, {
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
    await manejarErrorHttp(response, 'reporte financiero')
  }

  return (await response.json()) as ReporteFinancieroResponse
}
