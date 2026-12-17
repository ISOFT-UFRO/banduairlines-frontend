import type { RouteRecordRaw } from 'vue-router'
import { esAdministradorEnSesion } from '../../utils/busqueda/autenticacionAdmin'

function haySesionPasajero(): boolean {
  try {
    const crudo = sessionStorage.getItem('banduairlines.sesion')
    const sesion = crudo ? (JSON.parse(crudo) as { token?: unknown; rol?: unknown } | null) : null
    return typeof sesion?.token === 'string' && sesion.token.length > 0 && typeof sesion.rol === 'string'
  } catch {
    return false
  }
}

export default [
  { path: 'vuelos', name: 'admin-vuelos', component: () => import('../../views/administracion/VistaVuelos.vue') },
  { path: 'vuelos/nuevo', name: 'admin-vuelo-nuevo', component: () => import('../../views/administracion/FormularioVuelo.vue') },
  {
    path: 'vuelos/cabinas',
    name: 'admin-vuelo-cabinas',
    component: () => import('../../views/busqueda/admin/ConfigurarCabinas.vue'),
    meta: { rol: 'ADMINISTRADOR' },
    beforeEnter: to =>
      esAdministradorEnSesion()
        ? true
        : haySesionPasajero()
          ? { name: 'busqueda-vuelos' }
          : { name: 'cuentas-inicio-sesion', query: { redirect: to.fullPath } },
  },
  { path: 'vuelos/:id(\\d+)', name: 'admin-vuelo-detalle', component: () => import('../../views/administracion/DetalleVuelo.vue') },
  { path: 'vuelos/:id(\\d+)/editar', name: 'admin-vuelo-editar', component: () => import('../../views/administracion/FormularioVuelo.vue') },
] satisfies RouteRecordRaw[]
