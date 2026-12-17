import type { RouteRecordRaw } from 'vue-router'
import { obtenerToken } from '../../services/checkin/sesion'

const routes: RouteRecordRaw[] = [
  {
    path: '/checkin',
    redirect: '/checkin/formulario',
  },
  {
    path: '/checkin/formulario',
    name: 'checkin-formulario',
    component: () => import('../../views/checkin/FormularioView.vue'),
  },
  {
    path: '/checkin/invitado',
    name: 'checkin-invitado-formulario',
    component: () => import('../../views/checkin/InvitadoFormularioView.vue'),
  },
  {
    path: '/checkin/invitado/checkin',
    name: 'checkin-invitado-pasajeros',
    component: () => import('../../views/checkin/InvitadoPasajerosCheckinView.vue'),
  },
  {
    path: '/checkin/checkin',
    name: 'checkin-pasajeros',
    component: () => import('../../views/checkin/PasajerosCheckinView.vue'),
  },
  {
    path: '/checkin/reservas',
    name: 'checkin-reservas',
    component: () => import('../../views/checkin/MisReservasView.vue'),
  },
  {
    path: '/checkin/reservas/:codigo/tarjetas',
    name: 'checkin-tarjetas',
    component: () => import('../../views/checkin/TarjetasView.vue'),
  },
  {
    path: '/checkin/reservas/:codigo/itinerario',
    name: 'checkin-itinerario',
    component: () => import('../../views/checkin/ItinerarioPage.vue'),
    props: (ruta) => ({ pnr: String(ruta.params.codigo) }),
  },
  {
    path: '/checkin/reservas/:codigo/cancelar',
    name: 'checkin-cancelar-reserva',
    component: () => import('../../views/checkin/CancelarReservaPage.vue'),
    props: (ruta) => ({ pnr: String(ruta.params.codigo), esVisitante: !obtenerToken() }),
  },
]

export default routes
