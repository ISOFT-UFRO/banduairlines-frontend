import { CLAVE_SESION, notificarCambioSesion, type Sesion } from '../../composables/tracking/sesion'
import type { Rol } from '../../types/tracking/tracking'

export interface CuentaMock {
  id: 'pasajero' | 'administrador'
  etiqueta: string
  correo: string
  sesion: Sesion
}

export const CUENTAS_MOCK: readonly CuentaMock[] = [
  {
    id: 'pasajero',
    etiqueta: 'Pasajero',
    correo: 'pasajero@banduairlines.cl',
    sesion: {
      token: 'mock-pasajero',
      rol: 'PASAJERO',
      nombre: 'Valentina Rojas',
    },
  },
  {
    id: 'administrador',
    etiqueta: 'Administrador',
    correo: 'admin@banduairlines.cl',
    sesion: {
      token: 'mock-administrador',
      rol: 'ADMINISTRADOR',
      nombre: 'Administrador BanduAirlines',
    },
  },
]

export function cuentaMockPorRol(rol: Rol): CuentaMock | undefined {
  return CUENTAS_MOCK.find((c) => c.sesion.rol === rol)
}

/** Aplica o cierra una cuenta demo respetando el contrato compartido en sessionStorage. */
export function aplicarSesionMock(rol: Rol | null): void {
  if (!rol) {
    sessionStorage.removeItem(CLAVE_SESION)
  } else {
    const cuenta = cuentaMockPorRol(rol)
    if (cuenta) {
      sessionStorage.setItem(CLAVE_SESION, JSON.stringify(cuenta.sesion))
    }
  }
  notificarCambioSesion()
}
