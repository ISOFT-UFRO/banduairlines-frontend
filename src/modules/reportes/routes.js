export default [
  {
    path: '/reportes/:codigo',
    name: 'reportes-detalle',
    component: () => import('./views/VerReporteView.vue'),
    props: (route) => ({
      codigo: Number(route.params.codigo),
    }),
    meta: {
      title: 'Detalle de Reporte',
    },
  },
]
