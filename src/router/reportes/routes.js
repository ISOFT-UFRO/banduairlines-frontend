import MarcoAdministracion from '../../components/administracion/MarcoAdministracion.vue'
import { permitirAdministrador } from '../guardiasRol'

export default [
  {
    path: '/reportes',
    component: MarcoAdministracion,
    meta: { rol: 'ADMINISTRADOR' },
    beforeEnter: permitirAdministrador,
    children: [
      {
        path: '',
        name: 'reportes',
        component: () => import('../../views/reportes/ModuloReportesView.vue'),
      },
      {
        path: 'operacional',
        name: 'reportes-operacional',
        component: () => import('../../views/reportes/ReporteOperacionalView.vue'),
        meta: {
          title: 'Reporte Operacional',
        },
      },
    ],
  },
]