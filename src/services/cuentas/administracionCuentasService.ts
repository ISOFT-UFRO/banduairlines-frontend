import { solicitarConSesion } from './inicioSesionService'

const RUTA_ADMINISTRADORES = '/api/v1/admin/cuentas/administradores'

export interface Administrador {
  idUsuario: number
  nombres: string
  apellidos: string
  correo: string
  rol: 'ADMINISTRADOR'
  nivel: string | null
}

export interface AdministradoresPaginados {
  contenido: Administrador[]
  pagina: number
  tamano: number
  totalElementos: number
  totalPaginas: number
}

export interface SolicitudCrearAdministrador {
  nombres: string
  apellidos: string
  correo: string
  contrasenaInicial: string
}

export function listarAdministradores(pagina = 0, tamano = 20) {
  const parametros = new URLSearchParams({ pagina: String(pagina), tamano: String(tamano) })
  return solicitarConSesion<AdministradoresPaginados>(`${RUTA_ADMINISTRADORES}?${parametros}`, { method: 'GET' })
}

export function obtenerAdministrador(id: number) {
  return solicitarConSesion<Administrador>(`${RUTA_ADMINISTRADORES}/${id}`, { method: 'GET' })
}

export function crearAdministrador(datos: SolicitudCrearAdministrador) {
  return solicitarConSesion<Administrador>(RUTA_ADMINISTRADORES, {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}

export function desactivarAdministrador(id: number) {
  return solicitarConSesion<void>(`${RUTA_ADMINISTRADORES}/${id}`, { method: 'DELETE' })
}
