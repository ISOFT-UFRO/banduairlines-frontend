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
      {
        path: 'comercial',
        name: 'reportes-comercial',
        component: () => import('../../views/reportes/ReporteComercialView.vue'),
        meta: {
          title: 'Reporte Comercial y de Ventas',
        },
      },
      {
        path: 'financiero',
        name: 'reportes-financiero',
        component: () => import('../../views/reportes/ReporteFinancieroView.vue'),
        meta: {
          title: 'Reporte Financiero y de Pagos',
        },
      },
      {
        path: 'fidelizacion',
        name: 'reportes-fidelizacion',
        component: () => import('../../views/reportes/ReporteFidelizacionView.vue'),
        meta: {
          title: 'Reporte de Marketing y Fidelización',
        },
      },
    ],
  },
]