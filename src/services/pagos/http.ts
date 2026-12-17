import { obtenerTokenSesion } from './sesion'

// En desarrollo se usan rutas relativas: el proxy de Vite reenvía /api/v1 al backend y evita CORS.
const URL_BACKEND = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export const URL_API_PAGOS = `${URL_BACKEND}/api/v1/pagos`

export class ErrorPagos extends Error {
  readonly status: number
  readonly code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ErrorPagos'
    this.status = status
    this.code = code
  }
}

export interface OpcionesPagos {
  /** X-Compra-Token de una compra de invitado. */
  compraToken?: string | null
  metodo?: 'GET' | 'POST'
  cuerpo?: unknown
}

async function enviar(ruta: string, { compraToken, metodo = 'GET', cuerpo }: OpcionesPagos, acepta: string) {
  const headers = new Headers({ Accept: acepta })
  const jwt = obtenerTokenSesion()
  if (jwt) headers.set('Authorization', `Bearer ${jwt}`)
  if (compraToken) headers.set('X-Compra-Token', compraToken)
  if (cuerpo !== undefined) headers.set('Content-Type', 'application/json')

  let respuesta: Response
  try {
    respuesta = await fetch(URL_API_PAGOS + ruta, {
      method: metodo,
      headers,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      cache: 'no-store',
    })
  } catch {
    throw new ErrorPagos('No se pudo conectar con el servidor. Revisa tu conexión e inténtalo nuevamente.', 0, 'SIN_CONEXION')
  }

  if (!respuesta.ok) {
    const error = (await respuesta.json().catch(() => null)) as { message?: string; code?: string } | null
    throw new ErrorPagos(error?.message || `La solicitud falló (HTTP ${respuesta.status}).`, respuesta.status, error?.code)
  }
  return respuesta
}

export async function solicitarJson<T>(ruta: string, opciones: OpcionesPagos = {}): Promise<T> {
  const respuesta = await enviar(ruta, opciones, 'application/json')
  return (await respuesta.json()) as T
}

export async function solicitarArchivo(ruta: string, opciones: OpcionesPagos = {}): Promise<Blob> {
  const respuesta = await enviar(ruta, opciones, 'application/pdf')
  return respuesta.blob()
}
