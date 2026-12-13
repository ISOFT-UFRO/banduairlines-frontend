import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/checkin/formulario',
    name: 'checkin-formulario',
    component: () => import('./views/FormularioView.vue'),
  },
  {
    path: '/checkin/reservas',
    name: 'checkin-reservas',
    component: () => import('./views/MisReservasView.vue'),
  },
  {
    path: '/checkin/reservas/:codigo/tarjetas',
    name: 'checkin-tarjetas',
    component: () => import('./views/TarjetasView.vue'),
  },
]

export default routes
