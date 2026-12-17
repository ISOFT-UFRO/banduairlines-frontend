import type { RouteLocationNormalized } from 'vue-router'
import { usuarioActual } from '../services/cuentas/inicioSesionService'
import { esAdministradorEnSesion } from '../utils/busqueda/autenticacionAdmin'

function haySesionNoAdmin(): boolean {
  if (usuarioActual.value && usuarioActual.value.rol !== 'ADMINISTRADOR') return true
  try {
    const crudo = sessionStorage.getItem('banduairlines.sesion')
    const sesion = crudo ? (JSON.parse(crudo) as { token?: unknown; rol?: unknown } | null) : null
    return typeof sesion?.token === 'string' && sesion.token.length > 0 && sesion.rol !== 'ADMINISTRADOR'
  } catch {
    return false
  }
}

/** Restringe rutas administrativas al rol ADMINISTRADOR y conserva el retorno tras iniciar sesión. */
export function permitirAdministrador(to: RouteLocationNormalized) {
  if (usuarioActual.value?.rol === 'ADMINISTRADOR' || esAdministradorEnSesion()) return true
  return haySesionNoAdmin()
    ? { name: 'busqueda-vuelos' }
    : { name: 'cuentas-inicio-sesion', query: { redirect: to.fullPath } }
}
