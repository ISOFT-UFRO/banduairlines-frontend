import { solicitarApi } from './httpClient'
export interface SolicitudRegistroPasajero {
  nombres: string
  apellidos: string
  correo: string
  contrasena: string
  confirmacionContrasena: string
}
export interface RespuestaUsuario {
  idUsuario: number
  nombres: string
  apellidos: string
  correo: string
  rol: string
  nivel: string
}
export function registrarPasajero(datos: SolicitudRegistroPasajero): Promise<RespuestaUsuario> {
  return solicitarApi<RespuestaUsuario>('/api/v1/auth/registro', {
    method: 'POST',
    body: JSON.stringify(datos),
  })
}
