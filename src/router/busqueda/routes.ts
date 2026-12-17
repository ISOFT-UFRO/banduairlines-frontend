import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'busqueda-vuelos',
    component: () => import('../../views/busqueda/BusquedaVuelos.vue'),
  },
  {
    path: '/busqueda/admin/vuelos/cabinas',
    name: 'busqueda-vuelo-cabinas',
    meta: { rol: 'ADMINISTRADOR' },
    redirect: to => ({ name: 'admin-vuelo-cabinas', query: to.query }),
  },
]

export default routes
