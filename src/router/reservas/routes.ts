// Si cambian estas rutas, actualizar también "rutas" en composables/reservas/navegacion.ts.

import ConfirmacionPage from '../../views/reservas/ConfirmacionPage.vue'
import FlujoReservaPage from '../../views/reservas/FlujoReservaPage.vue'

const routes = [
  {
    path: '/reserva',
    name: 'reserva-flujo',
    component: FlujoReservaPage,
  },
  {
    path: '/reserva/confirmacion',
    name: 'reserva-confirmacion',
    component: ConfirmacionPage,
  },
]

export default routes
