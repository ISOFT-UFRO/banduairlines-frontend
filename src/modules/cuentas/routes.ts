import InicioSesionPage from './pages/InicioSesionPage.vue'
import RegistroPasajeroPage from './pages/RegistroPasajeroPage.vue'

const routes = [
  {
    path: '/cuentas/inicio-sesion',
    name: 'cuentas-inicio-sesion',
    component: InicioSesionPage,
  },
  {
    path: '/cuentas/registro',
    name: 'cuentas-registro',
    component: RegistroPasajeroPage,
  },
]

export default routes
