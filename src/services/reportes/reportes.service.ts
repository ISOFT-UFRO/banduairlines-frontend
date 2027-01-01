export const API_BASE_URL = (
  import.meta.env.DEV
    ? ''
    : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim()
).replace(/\/+$/, '')

export class ReportesApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ReportesApiError'
    this.status = status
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
      throw new ReportesApiError(detalle ?? 'Los filtros ingresados no son válidos.', 400)
    case 401:
      throw new ReportesApiError('La sesión no es válida o ha expirado.', 401)
    case 403:
      throw new ReportesApiError('No tienes permisos para consultar este reporte.', 403)
    case 404:
      throw new ReportesApiError(`El endpoint de ${contexto} no está disponible.`, 404)
    default:
      throw new ReportesApiError(
        detalle ? `HTTP ${response.status}: ${detalle}` : `El servidor respondió HTTP ${response.status}.`,
        response.status,
      )
  }
}

export async function fetchJsonReporte<T>(
  url: string,
  contexto: string,
  token?: string,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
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
    await manejarErrorHttp(response, contexto)
  }

  return (await response.json()) as T
}
