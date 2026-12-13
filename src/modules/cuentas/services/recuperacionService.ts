import { solicitarApi } from './httpClient'

const ruta = '/api/v1/auth/recuperaciones'
const opciones = { cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' } as const

export interface NuevaContrasena {
  nuevaContrasena: string
  confirmacionContrasena: string
}

export async function solicitarRecuperacion(correo: string, signal: AbortSignal) {
  const respuesta = await solicitarApi<{ mensaje: string }>(ruta, {
    ...opciones, signal, method: 'POST', body: JSON.stringify({ correo }),
  })
  if (!respuesta?.mensaje?.trim()) throw new Error('Respuesta de recuperación incompleta.')
}

export async function validarEnlace(codigo: string, signal: AbortSignal) {
  const respuesta = await solicitarApi<{ valido: boolean }>(ruta + '/' + encodeURIComponent(codigo), {
    ...opciones, signal,
  })
  if (typeof respuesta?.valido !== 'boolean') throw new Error('Respuesta de validación incompleta.')
  return respuesta.valido
}

export async function restablecerContrasena(codigo: string, datos: NuevaContrasena, signal: AbortSignal) {
  const respuesta = await solicitarApi<void>(ruta + '/' + encodeURIComponent(codigo), {
    ...opciones, signal, method: 'PUT', body: JSON.stringify(datos),
  })
  // El controlador confirma el cambio con 204 sin contenido.
  if (respuesta !== undefined) throw new Error('No se confirmó el cambio de contraseña.')
}
