
const routes = [
  {
    path: '/checkin/reservas/:codigo/cancelar',
    name: 'checkin-cancelar-reserva',
    component: () => import('./pages/CancelarReservaPage.vue'),
    props: (ruta: { params: Record<string, string | string[]> }) => ({ pnr: String(ruta.params.codigo) }),
  },
]

export default routes
