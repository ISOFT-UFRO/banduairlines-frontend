// En desarrollo se usan rutas relativas: el proxy de Vite (vite.config.ts) reenvía /api/v1 al backend y evita CORS.
const API_BASE_URL = import.meta.env.DEV ? '' : (
  import.meta.env.VITE_API_URL?.trim() || import.meta.env.VITE_API_BASE_URL?.trim() || ''
).replace(/\/+$/, '')

export interface DetalleErrorApi {
  campo: string
  mensaje: string
}

interface RespuestaErrorApi {
  code?: string
  message?: string
  details?: DetalleErrorApi[]
}

export class ErrorApi extends Error {
  readonly status: number
  readonly code?: string
  readonly details?: DetalleErrorApi[]

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: DetalleErrorApi[],
  ) {
    super(message)
    this.name = 'ErrorApi'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface OpcionesSolicitud extends RequestInit {
  tokenJwt?: string
}

export async function solicitarApi<T>(ruta: string, opciones: OpcionesSolicitud = {}): Promise<T> {
  const { tokenJwt, ...init } = opciones
  const headers = new Headers(init.headers)
  const pdf = headers.get('Accept') === 'application/pdf'
  if (!pdf) headers.set('Accept', 'application/json')
  if (init.body !== undefined) headers.set('Content-Type', 'application/json')
  if (tokenJwt) headers.set('Authorization', 'Bearer ' + tokenJwt)

  let respuesta: Response
  try {
    respuesta = await fetch(API_BASE_URL + ruta, { ...init, headers })
  } catch {
    throw new ErrorApi('No se pudo conectar con el servidor. Revisa tu conexión e inténtalo nuevamente.', 0, 'SIN_CONEXION')
  }

  if (respuesta.status === 204) {
    if (!respuesta.ok) throw new ErrorApi('La solicitud no pudo completarse.', respuesta.status)
    return undefined as T
  }

  const tipoContenido = respuesta.headers.get('content-type') ?? ''
  if (pdf && respuesta.ok) {
    if (!/^application\/pdf\b/i.test(tipoContenido)) throw new Error('La respuesta no es un PDF.')
    return await respuesta.blob() as T
  }
  const cuerpo: unknown = /^application\/(?:[\w.-]+\+)?json\b/i.test(tipoContenido)
    ? await respuesta.json().catch(() => null)
    : await respuesta.text().catch(() => '')

  if (!respuesta.ok) {
    const detalle = (cuerpo && typeof cuerpo === 'object' ? cuerpo : {}) as RespuestaErrorApi
    throw new ErrorApi(
      detalle.message || 'La solicitud falló (HTTP ' + respuesta.status + ').',
      respuesta.status,
      detalle.code,
      detalle.details,
    )
  }

  return cuerpo as T
}
