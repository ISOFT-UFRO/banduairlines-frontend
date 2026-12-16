import type { RouteRecordRaw } from 'vue-router'
import { esAdministradorEnSesion } from '../../utils/busqueda/autenticacionAdmin'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'busqueda-vuelos',
    component: () => import('../../views/busqueda/BusquedaVuelos.vue'),
  },
  {
    path: '/busqueda/admin/vuelos/cabinas',
    name: 'busqueda-vuelo-cabinas',
    component: () => import('../../views/busqueda/admin/ConfigurarCabinas.vue'),
    meta: { rol: 'ADMINISTRADOR' },
    beforeEnter: () => (esAdministradorEnSesion() ? true : { name: 'busqueda-vuelos' }),
  },
]

export default routes
