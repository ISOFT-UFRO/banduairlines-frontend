import { computed, shallowRef, watch, type Ref } from 'vue'
import { obtenerSesion, renovarSesion, usuarioActual } from '../cuentas/inicioSesionService'

const urlBackend = (
  import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? ''
).trim().replace(/\/+$/, '')

export interface IdentidadAdministracion {
  nombres: string
  rol: string
}

interface AutenticacionAdministracion {
  user: Readonly<Ref<IdentidadAdministracion | null>>
  getAccessToken: () => Promise<string | undefined>
  openAccount: () => void
}

interface SesionCompartida {
  token: string
  rol: string
  nombre: string
}

const claveSesion = 'banduairlines.sesion'

function leerSesionCompartida(): SesionCompartida | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(claveSesion) ?? 'null') as Partial<SesionCompartida> | null
    return typeof value?.token === 'string' && value.token && typeof value.rol === 'string' && typeof value.nombre === 'string'
      ? value as SesionCompartida
      : null
  } catch {
    return null
  }
}

const sesionCompartida = shallowRef(leerSesionCompartida())
window.addEventListener('banduairlines:sesion-cambiada', () => { sesionCompartida.value = leerSesionCompartida() })

// Cuentas tiene prioridad porque renueva el token; la sesión compartida es el contrato común entre módulos.
const usuarioPlataforma = computed<(IdentidadAdministracion & { id?: number }) | null>(previous => {
  const account = usuarioActual.value
  const shared = sesionCompartida.value
  const current = account
    ? { id: account.idUsuario, nombres: account.nombres, rol: account.rol }
    : shared && { id: undefined, nombres: shared.nombre, rol: shared.rol }
  // Renovar el token no cambia de usuario: se conserva la identidad para no recargar pantallas ni perder borradores.
  return previous && current && previous.id === current.id
    && previous.nombres === current.nombres && previous.rol === current.rol ? previous : current
})

async function obtenerTokenPlataforma() {
  if (!usuarioActual.value) return sesionCompartida.value?.token
  try {
    return (obtenerSesion() ?? await renovarSesion()).credencialAcceso
  } catch {
    return undefined
  }
}

export const sesionAdministracion = shallowRef<IdentidadAdministracion | null>(null)
let auth: Omit<AutenticacionAdministracion, 'openAccount'> & { openAccount?: () => void }
let stopSync: (() => void) | undefined

function conectarAutenticacion(integration: typeof auth) {
  stopSync?.()
  auth = integration
  stopSync = watch(integration.user, user => {
    sesionAdministracion.value = user?.rol === 'ADMINISTRADOR' ? user : null
  }, { immediate: true, flush: 'sync' })
}

export function configurarAutenticacionAdministracion(integration: AutenticacionAdministracion) {
  conectarAutenticacion(integration)
}

conectarAutenticacion({ user: usuarioPlataforma, getAccessToken: obtenerTokenPlataforma })

export function abrirCuentaAdministracion(irAInicioSesion: () => void) {
  if (auth.openAccount) auth.openAccount()
  else irAInicioSesion()
}

export async function solicitar<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = sesionAdministracion.value
  if (!session) throw new ErrorApi(401, 'Inicia sesión como administrador.')
  const token = await auth.getAccessToken()
  init.signal?.throwIfAborted()
  if (!token || sesionAdministracion.value !== session) throw new ErrorApi(401, 'Inicia sesión como administrador.')
  return enviarSolicitud<T>(path, init, token)
}

export class ErrorApi extends Error {
  readonly status: number
  readonly code: string | undefined

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.name = 'ErrorApi'
    this.status = status
    this.code = code
  }
}

export async function enviarSolicitud<T>(path: string, init: RequestInit = {}, accessToken?: string): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', 'Bearer ' + accessToken)

  let response: Response
  try {
    response = await fetch(urlBackend + '/api/v1' + path, { ...init, headers, redirect: 'error' })
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ErrorApi(0, 'No se pudo conectar al backend. Verifica que esté disponible e inténtalo de nuevo.')
  }

  if (response.status === 204) return undefined as T
  const content = response.headers.get('Content-Type')
  const data = content?.includes('json') ? await response.json().catch(error => {
    if (init.signal?.aborted) throw error
    return null
  }) : null
  if (!response.ok) {
    const fallback = response.status === 401 ? 'Inicia sesión como administrador.'
      : response.status === 403 ? 'Tu cuenta no tiene permisos para esta operación.'
      : response.status >= 500 ? 'El backend no está disponible en este momento.'
      : 'No se pudo completar la operación.'
    const details = data?.details?.map((detail: { mensaje: string }) => detail.mensaje).join(' ')
    throw new ErrorApi(response.status, details || data?.message || fallback, data?.code)
  }
  if (data === null) throw new ErrorApi(response.status, 'El backend entregó una respuesta inesperada.')
  return data as T
}

export function mensajeError(error: unknown): string {
  return error instanceof ErrorApi ? error.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.'
}

export function esDependenciaRuta(error: unknown): boolean {
  return error instanceof ErrorApi
    && (error.code === 'RUTA_CON_VUELOS_PROGRAMADOS' || error.code === 'RUTA_CON_VUELOS_ASOCIADOS')
}
