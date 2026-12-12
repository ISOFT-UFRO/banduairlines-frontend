export default [
  {
    path: '/reportes',
    name: 'reportes-historial',
    component: () => import('./views/HistorialReportesView.vue'),
    meta: {
      title: 'Historial de Reportes',
    },
  },
]
