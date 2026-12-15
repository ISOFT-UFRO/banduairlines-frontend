import PerfilPasajeroPage from '../../views/cuentas/PerfilPasajeroPage.vue'
import { solicitarConSesion } from '../../services/cuentas/inicioSesionService'
import { protegerVista } from '../../utils/cuentas/protegerVista'

const VistaProtegida = protegerVista(PerfilPasajeroPage, {
  propsPagina: { solicitar: solicitarConSesion },
})

export const rutaPerfilPasajero = {
  path: '/cuentas/perfil',
  name: 'cuentas-perfil',
  component: VistaProtegida,
}
