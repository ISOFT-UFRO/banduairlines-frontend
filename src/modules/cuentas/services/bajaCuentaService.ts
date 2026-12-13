import { solicitarConSesion } from './inicioSesionService'

export interface SolicitudBajaCuenta {
  contrasenaActual: string
}

export function solicitarBajaCuenta(datos: SolicitudBajaCuenta): Promise<void> {
  return solicitarConSesion<void>('/api/v1/cuentas/actual', {
    method: 'DELETE',
    body: JSON.stringify(datos),
  })
}
