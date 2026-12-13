import type { InjectionKey } from 'vue'

export interface UsuarioPerfil {
  idUsuario: number
  nombres: string
  apellidos: string
  correo: string
  rol: 'PASAJERO' | 'ADMINISTRADOR'
  nivel: 'BASICO' | 'PLATA' | 'ORO' | null
}

export type SolicitudAutenticada = <T>(ruta: string, init?: RequestInit) => Promise<T>
export const solicitudPerfilKey: InjectionKey<SolicitudAutenticada> = Symbol('cuentas-rf5-solicitud')
export type TipoDocumento = 'RUT' | 'PASAPORTE' | 'OTRO'
type Documento = { tipoDocumento: TipoDocumento; numeroDocumento: string }
type CambiosPerfil = { nombres?: string; apellidos?: string } &
  (Documento | { tipoDocumento?: never; numeroDocumento?: never })
type CambioClave = {
  contrasenaActual: string
  nuevaContrasena: string
  confirmacionContrasena: string
}

export interface SolicitudCorreo {
  idSolicitud: number
  correoEnmascarado: string
  fechaExpiracion: string
}

const cuenta = '/api/v1/cuentas/actual'
const solicitudes = cuenta + '/cambio-correo/solicitudes'

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

function validarUsuarioPerfil(valor: unknown): UsuarioPerfil {
  if (
    !esObjeto(valor) ||
    !Number.isSafeInteger(valor.idUsuario) ||
    typeof valor.nombres !== 'string' ||
    typeof valor.apellidos !== 'string' ||
    typeof valor.correo !== 'string' ||
    !['PASAJERO', 'ADMINISTRADOR'].includes(String(valor.rol)) ||
    !(valor.nivel === null || ['BASICO', 'PLATA', 'ORO'].includes(String(valor.nivel)))
  ) throw new Error('El servidor respondió con datos de perfil incompletos.')

  return valor as unknown as UsuarioPerfil
}

function idSolicitudValido(id: number): string {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new RangeError('La solicitud de cambio de correo no es válida.')
  }
  return encodeURIComponent(String(id))
}

export function sesionPerfilVencida(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const detalle = error as Error & { status?: number; code?: string }
  return detalle.status === 401 || detalle.code === 'NO_AUTENTICADO' ||
    detalle.message === 'Se requiere una sesión vigente.'
}

export function crearServicioPerfil(solicitar: SolicitudAutenticada) {
  const enviar = <T>(ruta: string, method: string, datos?: object) =>
    solicitar<T>(ruta, {
      method,
      cache: 'no-store',
      redirect: 'error',
      ...(datos === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      }),
    })

  return {
    async consultar() {
      return validarUsuarioPerfil(await enviar<unknown>(cuenta, 'GET'))
    },
    async actualizar(datos: CambiosPerfil) {
      return validarUsuarioPerfil(await enviar<unknown>(cuenta + '/perfil', 'PATCH', datos))
    },
    async solicitarCorreo(nuevoCorreo: string): Promise<SolicitudCorreo> {
      const respuesta = await enviar<unknown>(solicitudes, 'POST', { nuevoCorreo })
      if (
        !esObjeto(respuesta) ||
        !Number.isSafeInteger(respuesta.idSolicitud) || Number(respuesta.idSolicitud) <= 0 ||
        typeof respuesta.correoEnmascarado !== 'string' || !respuesta.correoEnmascarado.trim() ||
        typeof respuesta.fechaExpiracion !== 'string' || !Number.isFinite(Date.parse(respuesta.fechaExpiracion))
      ) throw new Error('El servidor respondió con una solicitud de cambio de correo incompleta.')

      return {
        idSolicitud: Number(respuesta.idSolicitud),
        correoEnmascarado: respuesta.correoEnmascarado,
        fechaExpiracion: respuesta.fechaExpiracion,
      }
    },
    async confirmarCorreo(id: number, codigo: string) {
      const idSeguro = idSolicitudValido(id)
      if (!/^\d{6}$/.test(codigo)) throw new RangeError('El código de confirmación debe tener seis dígitos.')
      return validarUsuarioPerfil(await enviar<unknown>(solicitudes + '/' + idSeguro, 'PUT', { codigo }))
    },
    cancelarCorreo: (id: number) => enviar<void>(solicitudes + '/' + idSolicitudValido(id), 'DELETE'),
    cambiarClave: (datos: CambioClave) => enviar<void>(cuenta + '/contrasena', 'PUT', datos),
  }
}

export function mensajePerfil(error: unknown, respaldo: string): string {
  if (!(error instanceof Error)) return respaldo
  const detalle = error as Error & {
    status?: number
    details?: { mensaje?: string }[]
    code?: string
  }
  if (sesionPerfilVencida(detalle)) return 'Tu sesión ya no está vigente. Vuelve a iniciar sesión.'
  if (detalle.status === 403) return 'Tu cuenta no tiene permiso para realizar esta operación.'
  if (detalle.code === 'CODIGO_VENCIDO') return 'El código venció. Puedes solicitar otro.'
  if (detalle.code === 'CODIGO_INCORRECTO') return 'El código no coincide. Revisa el código e inténtalo otra vez.'
  if (detalle.code === 'CONTRASENA_ACTUAL_INCORRECTA') return 'La contraseña actual no coincide.'
  if (detalle.code === 'CORREO_YA_REGISTRADO') return 'Ese correo ya está registrado.'
  if (detalle.status === 0) return 'No se pudo conectar con el servidor. Inténtalo nuevamente.'
  const campos = Array.isArray(detalle.details)
    ? detalle.details.map((campo) => campo.mensaje).filter(Boolean).join(' ')
    : ''
  if (detalle.status && detalle.status >= 400 && detalle.status < 500) {
    return campos || detalle.message || respaldo
  }
  return respaldo
}
