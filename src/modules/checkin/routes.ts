import type { RouteRecordRaw } from 'vue-router'
import { obtenerToken } from './services/sesion'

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
  {
    path: '/checkin/reservas/:codigo/cancelar',
    name: 'checkin-cancelar-reserva',
    component: () => import('./pages/CancelarReservaPage.vue'),
    props: (ruta) => ({ pnr: String(ruta.params.codigo), esVisitante: !obtenerToken() }),
  },
]

export default routes
