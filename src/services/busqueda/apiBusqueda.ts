const apiUrl = import.meta.env.DEV ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export const servicioNoDisponible = 'El servicio de vuelos no está disponible. Intenta nuevamente.'

const CLAVE_SESION = 'banduairlines.sesion'

/** Token de la sesión compartida (pasajero o administrador), si existe. */
function tokenSesion(): string | undefined {
  try {
    const sesion: unknown = JSON.parse(sessionStorage.getItem(CLAVE_SESION) ?? 'null')
    const token = typeof sesion === 'object' && sesion !== null ? (sesion as { token?: unknown }).token : undefined
    return typeof token === 'string' && token ? token : undefined
  } catch {
    return undefined
  }
}

export async function consultarBusqueda<T>(ruta: string, signal?: AbortSignal, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Accept', 'application/json')
  if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  // Los GET de búsqueda son públicos; la cotización (POST) requiere sesión.
  const token = init?.method && init.method !== 'GET' ? tokenSesion() : undefined
  if (token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${token}`)

  const respuesta = await fetch(apiUrl + '/api/v1/busqueda/' + ruta, {
    ...init,
    headers,
    signal,
  })

  if (!respuesta.ok) {
    if (respuesta.status >= 400 && respuesta.status < 500) {
      const error = await respuesta.json().catch(() => null)
      if (typeof error?.message === 'string' && error.message.trim()) throw new Error(error.message)
    }
    throw new Error(servicioNoDisponible)
  }
  if (!respuesta.headers.get('content-type')?.includes('application/json')) {
    throw new Error(servicioNoDisponible)
  }
  return respuesta.json().catch(() => { throw new Error(servicioNoDisponible) })
}
