import { computed, reactive, ref, shallowRef } from 'vue'
import { ErrorApi, solicitarApi } from './httpClient'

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

interface Sesion extends RespuestaSesion {
  expiraEn: number
  // Identifica el mismo inicio de sesión incluso después de rotar los tokens.
  origen: symbol
}

const opciones = { method: 'POST', cache: 'no-store', redirect: 'error' } as const
const sesion = shallowRef<Sesion | null>(null)
const aviso = ref('')
const renovando = ref(false)
const cerrando = ref(false)
let temporizador: ReturnType<typeof setTimeout> | undefined
let renovacion: Promise<Sesion> | undefined
let cierre: Promise<void> | undefined

export const usuarioActual = computed(() => sesion.value?.usuario)
export const avisoSesion = computed(() => aviso.value)
export const renovandoSesion = computed(() => renovando.value)
export const cerrandoSesion = computed(() => cerrando.value)

export function obtenerSesion() {
  const actual = sesion.value
  return actual && Date.now() < actual.expiraEn ? actual : null
}

export function actualizarDatosSesion(cambios: Partial<Pick<UsuarioSesion, 'nombres' | 'apellidos' | 'correo'>>) {
  const actual = obtenerSesion()
  if (!actual) return
  actual.usuario = { ...actual.usuario, ...cambios }
}

export function actualizarCorreoSesion(correo: string) {
  if (!correo.trim()) return
  actualizarDatosSesion({ correo: correo.trim() })
}

export function limpiarSesionLocal() {
  clearTimeout(temporizador)
  sesion.value = null
  renovacion = undefined
  renovando.value = false
  aviso.value = ''
}

function finalizar(mensaje: string) {
  limpiarSesionLocal()
  aviso.value = mensaje
}

function guardar(respuesta: RespuestaSesion, anterior?: Sesion): Sesion {
  if (
    respuesta?.tipoCredencial !== 'Bearer' ||
    !respuesta.credencialAcceso?.trim() ||
    !respuesta.credencialRenovacion?.trim() ||
    !Number.isSafeInteger(respuesta.segundosExpiracion) ||
    respuesta.segundosExpiracion <= 0 ||
    !Number.isSafeInteger(respuesta.usuario?.idUsuario) ||
    !['PASAJERO', 'ADMINISTRADOR'].includes(respuesta.usuario.rol) ||
    (anterior && anterior.usuario.idUsuario !== respuesta.usuario.idUsuario)
  ) {
    throw new Error('Respuesta de sesión incompleta.')
  }
  const duracion = respuesta.segundosExpiracion * 1000
  const nueva = reactive({
    ...respuesta,
    expiraEn: Date.now() + duracion,
    origen: anterior?.origen ?? Symbol(),
  }) as Sesion
  sesion.value = nueva
  aviso.value = ''
  clearTimeout(temporizador)
  const margen = Math.min(30_000, duracion / 10)
  temporizador = setTimeout(() => {
    if (sesion.value === nueva && !cerrando.value) {
      // El fallo ya queda reflejado en el aviso de sesión.
      void renovarSesion().catch(() => {})
    }
  }, duracion - margen)
  return nueva
}

export async function iniciarSesion(datos: SolicitudInicioSesion): Promise<UsuarioSesion> {
  if (cierre) await cierre
  const respuesta = await solicitarApi<RespuestaSesion>('/api/v1/auth/inicio-sesion', {
    ...opciones, body: JSON.stringify(datos),
  })
  return guardar(respuesta).usuario
}

async function rotar(actual: Sesion) {
  try {
    const respuesta = await solicitarApi<RespuestaSesion>('/api/v1/auth/renovacion', {
      ...opciones,
      body: JSON.stringify({ credencialRenovacion: actual.credencialRenovacion }),
    })
    if (sesion.value !== actual) throw new Error('La sesión cambió.')
    return guardar(respuesta, actual)
  } catch (error) {
    if (sesion.value === actual) {
      if (error instanceof ErrorApi && error.code === 'CREDENCIAL_RENOVACION_VENCIDA') {
        finalizar('Tu sesión venció. Inicia sesión de nuevo.')
      } else if (error instanceof ErrorApi && error.status === 401) {
        finalizar('Tu sesión ya no es válida. Inicia sesión de nuevo.')
      } else {
        finalizar('No se pudo renovar tu sesión. Vuelve a iniciar sesión.')
      }
    }
    throw error
  }
}

// Compartir una sola solicitud evita consumir dos veces la credencial de renovación.
export function renovarSesion(): Promise<Sesion> {
  const actual = sesion.value
  if (!actual) return Promise.reject(new Error('Se requiere una sesión.'))
  if (!renovacion) {
    renovando.value = true
    const pendiente = rotar(actual).finally(() => {
      if (renovacion === pendiente) {
        renovacion = undefined
        renovando.value = false
      }
    })
    renovacion = pendiente
  }
  return renovacion
}

function noAutorizado(error: unknown) {
  return error instanceof ErrorApi && error.status === 401
}

async function conCredenciales<T>(enviar: (actual: Sesion) => Promise<T>): Promise<T> {
  const origen = sesion.value?.origen
  if (!origen) throw new Error('Se requiere una sesión vigente.')
  const actual = await (renovacion ?? obtenerSesion() ?? renovarSesion())
  if (sesion.value?.origen !== origen) throw new Error('La sesión cambió.')
  try {
    return await enviar(actual)
  } catch (error) {
    if (!noAutorizado(error) || sesion.value?.origen !== origen) throw error
    // Una petición concurrente puede haber renovado ya este par de credenciales.
    const nueva = sesion.value === actual ? await renovarSesion() : sesion.value
    if (sesion.value !== nueva) throw error
    try {
      return await enviar(nueva)
    } catch (reintento) {
      if (noAutorizado(reintento) && sesion.value === nueva) {
        finalizar('Tu sesión ya no es válida. Inicia sesión de nuevo.')
      }
      throw reintento
    }
  }
}

export async function solicitarConSesion<T>(ruta: string, opciones: RequestInit = {}) {
  if (cerrando.value) throw new Error('Se está cerrando la sesión.')
  return conCredenciales(actual => solicitarApi<T>(ruta, {
    ...opciones, tokenJwt: actual.credencialAcceso,
  }))
}

export function cerrarSesion(): Promise<void> {
  if (cierre) return cierre
  const actual = sesion.value
  if (!actual) return Promise.resolve()
  cerrando.value = true
  clearTimeout(temporizador)
  cierre = conCredenciales(async vigente => {
    const respuesta = await solicitarApi<void>('/api/v1/auth/cierre-sesion', {
      ...opciones,
      body: JSON.stringify({ credencialRenovacion: vigente.credencialRenovacion }),
      tokenJwt: vigente.credencialAcceso,
    })
    if (respuesta !== undefined) throw new Error('Cierre sin confirmar.')
  }).then(() => {
    if (sesion.value?.origen === actual.origen) finalizar('Has cerrado sesión correctamente.')
  }).catch(error => {
    if (sesion.value?.origen === actual.origen) {
      finalizar('Saliste de este dispositivo. No pudimos confirmar el cierre en el servidor.')
    }
    throw error
  }).finally(() => {
    cerrando.value = false
    cierre = undefined
  })
  return cierre
}
