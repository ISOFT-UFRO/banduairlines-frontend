import { solicitarConSesion } from './inicioSesionService'

const RUTA_SOLICITUDES = '/api/v1/cuentas/actual/cambio-correo/solicitudes'
const opcionesSinCache = { cache: 'no-store', redirect: 'error' } as const

export interface SolicitudCambioCorreo
  extends Record<string, unknown> {
  idSolicitud: number
  correoEnmascarado: string
  fechaExpiracion: string
}

export interface RespuestaCambioCorreo {
  correo: string
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

export async function solicitarCambioCorreo(nuevoCorreo: string): Promise<SolicitudCambioCorreo> {
  const respuesta = await solicitarConSesion<unknown>(RUTA_SOLICITUDES, {
    ...opcionesSinCache,
    method: 'POST',
    body: JSON.stringify({ nuevoCorreo }),
  })

  if (
    !esObjeto(respuesta) ||
    !Number.isSafeInteger(respuesta.idSolicitud) ||
    Number(respuesta.idSolicitud) <= 0 ||
    typeof respuesta.correoEnmascarado !== 'string' ||
    !respuesta.correoEnmascarado.trim() ||
    typeof respuesta.fechaExpiracion !== 'string' ||
    !Number.isFinite(Date.parse(respuesta.fechaExpiracion))
  ) {
    throw new Error('El servidor respondió con una solicitud de cambio de correo incompleta.')
  }

  return {
    idSolicitud: Number(respuesta.idSolicitud),
    correoEnmascarado: respuesta.correoEnmascarado,
    fechaExpiracion: respuesta.fechaExpiracion,
  }
}

export async function confirmarCambioCorreo(
  idSolicitud: number,
  codigo: string,
): Promise<RespuestaCambioCorreo> {
  if (!Number.isSafeInteger(idSolicitud) || idSolicitud <= 0 || !/^\d{6}$/.test(codigo)) {
    throw new Error('La solicitud o el código de confirmación no son válidos.')
  }

  const respuesta = await solicitarConSesion<unknown>(
    `${RUTA_SOLICITUDES}/${encodeURIComponent(String(idSolicitud))}`,
    {
      ...opcionesSinCache,
      method: 'PUT',
      body: JSON.stringify({ codigo }),
    },
  )

  if (!esObjeto(respuesta) || typeof respuesta.correo !== 'string' || !respuesta.correo.trim()) {
    throw new Error('El servidor confirmó la solicitud sin devolver el correo actualizado.')
  }

  return { correo: respuesta.correo }
}

export function cancelarCambioCorreo(idSolicitud: number) {
  if (!Number.isSafeInteger(idSolicitud) || idSolicitud <= 0) {
    throw new Error('La solicitud de cambio de correo no es válida.')
  }

  return solicitarConSesion<void>(
    `${RUTA_SOLICITUDES}/${encodeURIComponent(String(idSolicitud))}`,
    { ...opcionesSinCache, method: 'DELETE' },
  )
}
