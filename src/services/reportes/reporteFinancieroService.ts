import type {
  EstadoPagoFiltro,
  FiltroReporteFinanciero,
  ReporteFinancieroResponse,
} from '../../types/reportes/reporteFinanciero'
import { API_BASE_URL, fetchJsonReporte } from './reportes.service'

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

  return fetchJsonReporte<ReporteFinancieroResponse>(
    `${URL_FINANCIERO}?${query.toString()}`,
    'reporte financiero',
    token,
  )
}
