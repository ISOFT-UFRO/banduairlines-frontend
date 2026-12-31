import type { ReporteResumenTresDiasResponse } from '../../types/reportes/panelReportes'
import { fechaLocal } from '../../utils/reportes/fechas'
import {
  API_BASE_URL,
  construirHeaders,
  manejarErrorHttp,
} from './reporteOperacionalService'
import { ReportesApiError } from './reportes.service'

const URL_RESUMEN_3DIAS = `${API_BASE_URL}/api/v1/admin/reportes/resumen-3dias`

export function calcularUltimos3Dias(referencia = new Date()) {
  const hastaDate = new Date(referencia.getFullYear(), referencia.getMonth(), referencia.getDate())
  const desdeDate = new Date(hastaDate)
  desdeDate.setDate(hastaDate.getDate() - 2)
  return {
    desde: fechaLocal(desdeDate),
    hasta: fechaLocal(hastaDate),
  }
}

export async function obtenerResumenTresDias(
  desde: string,
  hasta: string,
  token?: string,
): Promise<ReporteResumenTresDiasResponse> {
  const query = new URLSearchParams({ desde, hasta })

  let response: Response
  try {
    response = await fetch(`${URL_RESUMEN_3DIAS}?${query.toString()}`, {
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
    await manejarErrorHttp(response, 'resumen general de últimos 3 días')
  }

  return (await response.json()) as ReporteResumenTresDiasResponse
}
