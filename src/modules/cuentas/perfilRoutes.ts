import PerfilPasajeroPage from './pages/PerfilPasajeroPage.vue'
import { solicitarConSesion } from './services/inicioSesionService'
import { protegerVista } from './protegerVista'

const VistaProtegida = protegerVista(PerfilPasajeroPage, {
  propsPagina: { solicitar: solicitarConSesion },
})

export const rutaPerfilPasajero = {
  path: '/cuentas/perfil',
  name: 'cuentas-perfil',
  component: VistaProtegida,
}
