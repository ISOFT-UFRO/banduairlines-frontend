// Si cambian estas rutas, actualizar también "rutas" en estado/navegacion.ts.

import ConfirmacionPage from './pages/ConfirmacionPage.vue'
import FlujoReservaPage from './pages/FlujoReservaPage.vue'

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
