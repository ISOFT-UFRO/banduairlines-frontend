export interface AutenticacionBusqueda {
  obtenerToken: () => Promise<string | undefined>
  esAdministrador: () => boolean
}

let autenticacion: AutenticacionBusqueda | undefined

export function configurarAutenticacionBusqueda(integracion: AutenticacionBusqueda) {
  autenticacion = integracion
}

export const mensajeSinSesion = 'Inicia sesión como administrador para programar vuelos.'

export async function obtenerCredencial() {
  if (!autenticacion || !autenticacion.esAdministrador()) throw new Error(mensajeSinSesion)
  const token = await autenticacion.obtenerToken()
  if (!token) throw new Error(mensajeSinSesion)
  return token
}
