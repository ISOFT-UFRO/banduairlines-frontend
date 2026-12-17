import { permitirAdministrador } from '../guardiasRol'

export default [
  {
    path: '/reportes',
    name: 'reportes',
    component: () => import('../../views/reportes/ModuloReportesView.vue'),
    meta: { rol: 'ADMINISTRADOR' },
    beforeEnter: permitirAdministrador,
  },
  {
    path: '/reportes/:codigo',
    name: 'reportes-detalle',
    component: () => import('../../views/reportes/VerReporteView.vue'),
    props: (route) => ({
      codigo: Number(route.params.codigo),
    }),
    meta: {
      title: 'Detalle de Reporte',
      rol: 'ADMINISTRADOR',
    },
    beforeEnter: (to) => {
      const acceso = permitirAdministrador(to)
      if (acceso !== true) return acceso
      const codigo = Number(to.params.codigo)
      return Number.isInteger(codigo) && codigo > 0 ? true : { name: 'reportes' }
    },
  },
]