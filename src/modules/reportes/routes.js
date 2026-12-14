export default [
  {
    path: '/reportes/panel',
    name: 'reportes-panel',
    component: () => import('./views/PanelReportesView.vue'),
    meta: {
      title: 'Panel de Reportes',
    },
  },
]