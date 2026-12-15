import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'busqueda-vuelos',
    component: () => import('../../views/busqueda/BusquedaVuelos.vue'),
  },
]

export default routes
