import { obtenerTokenSesion } from './sesion'
import { URL_API } from './urlApi'

export interface DetalleError {
  campo: string
  mensaje: string
}

/** Error de la API con el `code` y los `details` que entrega GlobalExceptionHandler. */
export class ErrorApi extends Error {
  readonly status: number
  readonly code: string
  readonly details: DetalleError[]

  constructor(status: number, code: string, message: string, details: DetalleError[] = []) {
    super(message)
    this.name = 'ErrorApi'
    this.status = status
    this.code = code
    this.details = details
  }
}

export interface OpcionesPeticion {
  /** Cabeceras extra, p. ej. `X-Compra-Token` en compras de invitado. */
  headers?: Record<string, string>
  query?: Record<string, string | number | boolean | null | undefined>
}

function construirUrl(ruta: string, query?: OpcionesPeticion['query']): string {
  const url = URL_API + ruta
  if (!query) return url
  const params = new URLSearchParams()
  for (const [clave, valor] of Object.entries(query)) {
    if (valor !== undefined && valor !== null) params.append(clave, String(valor))
  }
  const texto = params.toString()
  return texto ? `${url}?${texto}` : url
}

async function enviar(metodo: string, ruta: string, cuerpo?: unknown, opciones: OpcionesPeticion = {}): Promise<Response> {
  const headers = new Headers(opciones.headers)
  headers.set('Accept', 'application/json')
  if (cuerpo !== undefined) headers.set('Content-Type', 'application/json')
  const token = obtenerTokenSesion()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const pedir = () =>
    fetch(construirUrl(ruta, opciones.query), {
      method: metodo,
      headers,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })

  let respuesta: Response
  try {
    respuesta = await pedir()
    // Una sesión vencida no debe frenar una compra de invitado, que se autoriza con X-Compra-Token.
    if (respuesta.status === 401 && token && headers.has('X-Compra-Token')) {
      headers.delete('Authorization')
      respuesta = await pedir()
    }
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', 'No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.')
  }

  if (!respuesta.ok) {
    const datos = (await respuesta.json().catch(() => null)) as Partial<{
      code: string
      message: string
      details: DetalleError[]
    }> | null
    throw new ErrorApi(
      respuesta.status,
      datos?.code ?? 'ERROR_DESCONOCIDO',
      datos?.message ?? `La solicitud falló (HTTP ${respuesta.status}).`,
      datos?.details ?? [],
    )
  }
  return respuesta
}

async function json<T>(respuesta: Response): Promise<T> {
  if (respuesta.status === 204) return undefined as T
  const tipo = respuesta.headers.get('Content-Type') ?? ''
  return (tipo.includes('json') ? await respuesta.json() : await respuesta.text()) as T
}

export const api = {
  get: async <T>(ruta: string, opciones?: OpcionesPeticion) => json<T>(await enviar('GET', ruta, undefined, opciones)),
  post: async <T>(ruta: string, cuerpo?: unknown, opciones?: OpcionesPeticion) =>
    json<T>(await enviar('POST', ruta, cuerpo, opciones)),
  put: async <T>(ruta: string, cuerpo?: unknown, opciones?: OpcionesPeticion) =>
    json<T>(await enviar('PUT', ruta, cuerpo, opciones)),
  delete: async <T>(ruta: string, opciones?: OpcionesPeticion) => json<T>(await enviar('DELETE', ruta, undefined, opciones)),
}

/** Descarga un archivo (p. ej. la boleta en PDF). */
export async function descargarArchivo(ruta: string, opciones?: OpcionesPeticion): Promise<Blob> {
  return (await enviar('GET', ruta, undefined, opciones)).blob()
}
