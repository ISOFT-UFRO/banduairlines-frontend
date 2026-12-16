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
const accesoVigente = ref(false)
const aviso = ref('')
const renovando = ref(false)
const cerrando = ref(false)
let vencimientoAcceso: ReturnType<typeof setTimeout> | undefined
let temporizador: ReturnType<typeof setTimeout> | undefined
let renovacion: Promise<Sesion> | undefined
let cierre: Promise<void> | undefined
const clavePrivada = 'banduairlines.cuentas.sesion'
const claveCompartida = 'banduairlines.sesion'

// El contrato compartido nunca incluye la credencial de renovación.
function sincronizar(actual: Sesion | null) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(claveCompartida)
      sessionStorage.removeItem(clavePrivada)
      if (actual) {
        const { nombres, apellidos, rol } = actual.usuario
        sessionStorage.setItem(clavePrivada, JSON.stringify(actual))
        sessionStorage.setItem(claveCompartida, JSON.stringify({
          token: actual.credencialAcceso, rol, nombre: `${nombres} ${apellidos}`.trim(),
        }))
      }
    }
  } catch {
    // El navegador puede bloquear el almacenamiento. La sesión sigue en memoria.
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('banduairlines:sesion-cambiada'))
  }
}

function restaurarSesion() {
  try {
    if (typeof sessionStorage === 'undefined') return
    const datos = sessionStorage.getItem(clavePrivada)
    if (!datos && !sessionStorage.getItem(claveCompartida)) return
    if (datos) {
      const guardada: Sesion = JSON.parse(datos)
      const restante = guardada.expiraEn - Date.now()
      if (Number.isSafeInteger(guardada.expiraEn) && restante > 0 &&
          restante <= guardada.segundosExpiracion * 1000) {
        guardar(guardada, undefined, guardada.expiraEn)
        return
      }
    }
  } catch {
    // Una sesión incompleta o corrupta no debe impedir el arranque.
  }
  sincronizar(null)
}

export const usuarioActual = computed(() => accesoVigente.value ? sesion.value?.usuario : undefined)
export const avisoSesion = computed(() => aviso.value)
export const renovandoSesion = computed(() => renovando.value)
export const cerrandoSesion = computed(() => cerrando.value)

export function obtenerSesion() {
  const actual = sesion.value
  return accesoVigente.value && actual && Date.now() < actual.expiraEn ? actual : null
}

export function obtenerCredencialAcceso(): string | null {
  return obtenerSesion()?.credencialAcceso ?? null
}

export function actualizarDatosSesion(cambios: Partial<Pick<UsuarioSesion, 'nombres' | 'apellidos' | 'correo'>>) {
  const actual = obtenerSesion()
  if (!actual) return
  actual.usuario = { ...actual.usuario, ...cambios }
  sincronizar(actual)
}

export function actualizarCorreoSesion(correo: string) {
  if (!correo.trim()) return
  actualizarDatosSesion({ correo: correo.trim() })
}

export function limpiarSesionLocal() {
  clearTimeout(vencimientoAcceso)
  clearTimeout(temporizador)
  accesoVigente.value = false
  sesion.value = null
  renovacion = undefined
  renovando.value = false
  aviso.value = ''
  if (!cerrando.value) sincronizar(null)
}

function finalizar(mensaje: string) {
  limpiarSesionLocal()
  aviso.value = mensaje
}

function guardar(respuesta: RespuestaSesion, anterior?: Sesion, vencimiento?: number): Sesion {
  if (
    respuesta?.tipoCredencial !== 'Bearer' ||
    !respuesta.credencialAcceso?.trim() ||
    !respuesta.credencialRenovacion?.trim() ||
    !Number.isSafeInteger(respuesta.segundosExpiracion) ||
    respuesta.segundosExpiracion <= 0 ||
    !Number.isSafeInteger(respuesta.usuario?.idUsuario) ||
    typeof respuesta.usuario.nombres !== 'string' ||
    typeof respuesta.usuario.apellidos !== 'string' ||
    typeof respuesta.usuario.correo !== 'string' ||
    !['PASAJERO', 'ADMINISTRADOR'].includes(respuesta.usuario.rol) ||
    (anterior && anterior.usuario.idUsuario !== respuesta.usuario.idUsuario)
  ) {
    throw new Error('Respuesta de sesión incompleta.')
  }
  const ahora = Date.now()
  const expiraEn = vencimiento ?? ahora + respuesta.segundosExpiracion * 1000
  const duracion = expiraEn - ahora
  if (duracion <= 0) throw new Error('Sesión vencida.')
  const nueva = reactive({
    usuario: respuesta.usuario,
    tipoCredencial: respuesta.tipoCredencial,
    credencialAcceso: respuesta.credencialAcceso,
    credencialRenovacion: respuesta.credencialRenovacion,
    segundosExpiracion: respuesta.segundosExpiracion,
    expiraEn,
    origen: anterior?.origen ?? Symbol(),
  }) as Sesion
  sesion.value = nueva
  accesoVigente.value = !cerrando.value
  if (!cerrando.value) sincronizar(nueva)
  aviso.value = ''
  clearTimeout(vencimientoAcceso)
  clearTimeout(temporizador)
  // Si la renovación tarda, impedir que otros módulos lean el acceso caducado.
  vencimientoAcceso = setTimeout(() => {
    if (sesion.value === nueva && Date.now() >= expiraEn) {
      accesoVigente.value = false
      sincronizar(null)
    }
  }, Math.min(duracion, 2_147_483_647))
  const margen = Math.min(30_000, duracion / 10)
  temporizador = setTimeout(() => {
    if (sesion.value === nueva && !cerrando.value) {
      // El fallo ya queda reflejado en el aviso de sesión.
      void renovarSesion().catch(() => {})
    }
  }, Math.min(duracion - margen, 2_147_483_647))
  return nueva
}

export async function iniciarSesion(datos: SolicitudInicioSesion): Promise<UsuarioSesion> {
  if (cierre) await cierre
  // Una renovación anterior no debe sobrescribir un nuevo inicio de sesión.
  if (sesion.value && !obtenerSesion()) limpiarSesionLocal()
  const respuesta = await solicitarApi<RespuestaSesion>('/api/v1/auth/inicio-sesion', {
    ...opciones, body: JSON.stringify(datos),
  })
  return guardar(respuesta).usuario
}

async function rotar(actual: Sesion) {
  const controlador = new AbortController()
  let plazo: ReturnType<typeof setTimeout> | undefined
  try {
    const limite = new Promise<never>((_, rechazar) => {
      plazo = setTimeout(() => {
        controlador.abort()
        rechazar(new Error('La renovación de sesión superó el tiempo límite.'))
      }, 15_000)
    })
    const respuesta = await Promise.race([
      solicitarApi<RespuestaSesion>('/api/v1/auth/renovacion', {
        ...opciones, signal: controlador.signal,
        body: JSON.stringify({ credencialRenovacion: actual.credencialRenovacion }),
      }),
      limite,
    ])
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
  } finally {
    clearTimeout(plazo)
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
  sincronizar(null)
  clearTimeout(vencimientoAcceso)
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

restaurarSesion()
