// Punto único donde RESERVA consulta la sesión del usuario.
//
// Contrato compartido entre módulos (el mismo que usan Check-in y Tracking): quien inicia la sesión
// guarda { token, rol, nombre } en sessionStorage y dispara EVENTO_SESION_CAMBIADA. Aquí solo se lee.

import { computed, shallowRef } from 'vue'
import { URL_API } from './urlApi'

const CLAVE_SESION = 'banduairlines.sesion'
const EVENTO_SESION_CAMBIADA = 'banduairlines:sesion-cambiada'

export interface Sesion {
  token: string
  rol: 'PASAJERO' | 'ADMINISTRADOR'
  nombre: string
}

export interface UsuarioSesion {
  idUsuario: number
  nombres: string
  apellidos: string
  correo: string
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

function esSesion(valor: unknown): valor is Sesion {
  return (
    esObjeto(valor) &&
    typeof valor.token === 'string' &&
    valor.token.length > 0 &&
    (valor.rol === 'PASAJERO' || valor.rol === 'ADMINISTRADOR') &&
    typeof valor.nombre === 'string'
  )
}

function esUsuario(valor: unknown): valor is UsuarioSesion {
  return (
    esObjeto(valor) &&
    typeof valor.idUsuario === 'number' &&
    typeof valor.nombres === 'string' &&
    typeof valor.apellidos === 'string' &&
    typeof valor.correo === 'string'
  )
}

/** Sesión guardada, o null si no hay o si lo guardado no es válido. */
function leerSesion(): Sesion | null {
  try {
    const valor: unknown = JSON.parse(sessionStorage.getItem(CLAVE_SESION) ?? 'null')
    return esSesion(valor) ? valor : null
  } catch {
    return null
  }
}

const sesion = shallowRef<Sesion | null>(null)
const usuario = shallowRef<UsuarioSesion | null>(null)
const sesionLectura = computed(() => sesion.value)
const usuarioLectura = computed(() => usuario.value)

async function cargarUsuario({ token }: Sesion): Promise<void> {
  try {
    const respuesta = await fetch(`${URL_API}/cuentas/actual`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    if (!respuesta.ok) return
    const datos: unknown = await respuesta.json()
    // Si mientras tanto cambió la sesión, esta respuesta es de otra cuenta.
    if (esUsuario(datos) && sesion.value?.token === token) usuario.value = datos
  } catch {
    // Sin los datos de la cuenta solo se pierde el autocompletado; la compra sigue igual.
  }
}

function actualizar(): void {
  const nueva = leerSesion()
  if (nueva?.token !== sesion.value?.token) usuario.value = esUsuario(nueva) ? nueva : null
  sesion.value = nueva
  if (nueva && !usuario.value) void cargarUsuario(nueva)
}

window.addEventListener(EVENTO_SESION_CAMBIADA, actualizar)

/**
 * Sesión reactiva para las pantallas: cambia cuando otro módulo inicia o cierra la sesión.
 *
 * `usuario` puede seguir en null un momento después de iniciar sesión: el contrato compartido no trae
 * nombres, apellidos ni correo, y hay que pedirlos al backend. Para saber si hay sesión, usar `sesion`.
 */
export function usarSesion() {
  actualizar()
  return { sesion: sesionLectura, usuario: usuarioLectura }
}

export function obtenerUsuarioSesion(): UsuarioSesion | null {
  return usuario.value
}

/** Se lee siempre de sessionStorage: Cuentas renueva el token mientras dura la compra. */
export function obtenerTokenSesion(): string | null {
  return leerSesion()?.token ?? null
}
