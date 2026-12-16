const apiUrl = import.meta.env.DEV ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export const servicioNoDisponible = 'El servicio de vuelos no está disponible. Intenta nuevamente.'

export async function consultarBusqueda<T>(ruta: string, signal?: AbortSignal): Promise<T> {
  const respuesta = await fetch(apiUrl + '/api/v1/busqueda/' + ruta, {
    headers: { Accept: 'application/json' },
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
