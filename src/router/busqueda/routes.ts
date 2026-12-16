import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'busqueda-vuelos',
    component: () => import('../../views/busqueda/BusquedaVuelos.vue'),
  },
  {
    path: '/busqueda/admin/vuelos/nuevo',
    name: 'busqueda-vuelo-programar',
    component: () => import('../../views/busqueda/admin/ProgramarVuelo.vue'),
    meta: { rol: 'ADMINISTRADOR' },
  },
  {
    path: '/busqueda/admin/vuelos/modificar',
    name: 'busqueda-vuelo-modificar',
    component: () => import('../../views/busqueda/admin/ModificarVuelo.vue'),
    meta: { rol: 'ADMINISTRADOR' },
  },
  {
    path: '/busqueda/admin/vuelos/cabinas',
    name: 'busqueda-vuelo-cabinas',
    component: () => import('../../views/busqueda/admin/ConfigurarCabinas.vue'),
    meta: { rol: 'ADMINISTRADOR' },
  },
]

export default routes
