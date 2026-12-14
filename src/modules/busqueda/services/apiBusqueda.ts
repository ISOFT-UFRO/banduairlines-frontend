const apiUrl = (import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8080' : ''))
  .replace(/\/+$/, '')

const MENSAJE_GENERICO = 'El servicio de vuelos no está disponible. Intenta nuevamente.'

export async function consultarBusqueda<T>(ruta: string, signal?: AbortSignal): Promise<T> {
  const respuesta = await fetch(apiUrl + '/api/v1/busqueda/' + ruta, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!respuesta.ok) {
    if (respuesta.status >= 400 && respuesta.status < 500) {
      const error = await respuesta.json().catch(() => null)
      if (typeof error?.message === 'string') throw new Error(error.message)
    }
    throw new Error(MENSAJE_GENERICO)
  }
  if (!respuesta.headers.get('content-type')?.includes('application/json')) {
    throw new Error(MENSAJE_GENERICO)
  }
  return respuesta.json()
}
