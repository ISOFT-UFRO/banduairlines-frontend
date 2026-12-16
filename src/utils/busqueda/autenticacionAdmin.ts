export interface AutenticacionBusqueda {
  obtenerToken: () => Promise<string | undefined>
  esAdministrador: () => boolean
}

let autenticacion: AutenticacionBusqueda | undefined

export function configurarAutenticacionBusqueda(integracion: AutenticacionBusqueda) {
  autenticacion = integracion
}

export const mensajeSinSesion = 'Inicia sesión como administrador para programar vuelos.'

const CLAVE_SESION = 'banduairlines.sesion'

function tokenDeSesionCompartida() {
  try {
    const crudo = sessionStorage.getItem(CLAVE_SESION)
    const sesion: unknown = crudo ? JSON.parse(crudo) : null
    if (typeof sesion !== 'object' || sesion === null) return undefined
    const { token, rol } = sesion as { token?: unknown, rol?: unknown }
    return rol === 'ADMINISTRADOR' && typeof token === 'string' && token ? token : undefined
  } catch {
    return undefined
  }
}

export const EVENTO_SESION_CAMBIADA = 'banduairlines:sesion-cambiada'

export function esAdministradorEnSesion() {
  if (autenticacion) return autenticacion.esAdministrador()
  return tokenDeSesionCompartida() !== undefined
}

export async function obtenerCredencial() {
  if (autenticacion) {
    if (!autenticacion.esAdministrador()) throw new Error(mensajeSinSesion)
    const token = await autenticacion.obtenerToken()
    if (!token) throw new Error(mensajeSinSesion)
    return token
  }
  const token = tokenDeSesionCompartida()
  if (!token) throw new Error(mensajeSinSesion)
  return token
}
