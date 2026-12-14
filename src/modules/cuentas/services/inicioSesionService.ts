import { solicitarApi } from './httpClient'

export interface SolicitudInicioSesion {
  correo: string
  contrasena: string
}

export interface UsuarioSesion {
  idUsuario: number
  nombres: string
  apellidos: string
  correo: string
  rol: 'PASAJERO' | 'ADMINISTRADOR'
  nivel: 'BASICO' | 'PLATA' | 'ORO' | null
}

interface RespuestaSesion {
  credencialAcceso: string
  credencialRenovacion: string
  tipoCredencial: 'Bearer'
  segundosExpiracion: number
  usuario: UsuarioSesion
}

// Compartida en memoria entre vistas. No persistir credenciales en el navegador.
let sesion: (RespuestaSesion & { expiraEn: number }) | null = null

export function obtenerSesion() {
  return sesion && Date.now() < sesion.expiraEn ? sesion : null
}

export function actualizarDatosSesion(cambios: Partial<Pick<UsuarioSesion, 'nombres' | 'apellidos' | 'correo'>>) {
  const actual = obtenerSesion()
  if (!actual) return

  sesion = {
    ...actual,
    usuario: { ...actual.usuario, ...cambios },
  }
}

export function actualizarCorreoSesion(correo: string) {
  if (!correo.trim()) return
  actualizarDatosSesion({ correo: correo.trim() })
}

export function solicitarConSesion<T>(ruta: string, opciones: RequestInit = {}) {
  const actual = obtenerSesion()
  if (!actual) throw new Error('Se requiere una sesión vigente.')
  return solicitarApi<T>(ruta, { ...opciones, tokenJwt: actual.credencialAcceso })
}

export async function iniciarSesion(datos: SolicitudInicioSesion): Promise<UsuarioSesion> {
  const respuesta = await solicitarApi<RespuestaSesion>('/api/v1/auth/inicio-sesion', {
    method: 'POST',
    body: JSON.stringify(datos),
    cache: 'no-store',
    redirect: 'error',
  })
  if (
    respuesta?.tipoCredencial !== 'Bearer' ||
    !respuesta.credencialAcceso?.trim() ||
    !respuesta.credencialRenovacion?.trim() ||
    !Number.isSafeInteger(respuesta.segundosExpiracion) ||
    respuesta.segundosExpiracion <= 0 ||
    !Number.isSafeInteger(respuesta.usuario?.idUsuario) ||
    !['PASAJERO', 'ADMINISTRADOR'].includes(respuesta.usuario.rol)
  ) {
    throw new Error('Respuesta de sesión incompleta.')
  }
  sesion = { ...respuesta, expiraEn: Date.now() + respuesta.segundosExpiracion * 1000 }
  return respuesta.usuario
}


export function limpiarSesionLocal() {
  sesion = null
}

export async function cerrarSesion() {
  const actual = sesion
  if (!actual) return

  try {
    await solicitarApi<void>('/api/v1/auth/cierre-sesion', {
      method: 'POST',
      body: JSON.stringify({ credencialRenovacion: actual.credencialRenovacion }),
      tokenJwt: actual.credencialAcceso,
      cache: 'no-store',
      redirect: 'error',
    })
  } finally {
    sesion = null
  }
}
