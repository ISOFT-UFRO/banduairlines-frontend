import InicioSesionPage from './pages/InicioSesionPage.vue'
import RegistroPasajeroPage from './pages/RegistroPasajeroPage.vue'
import CatalogoBeneficiosPage from './pages/CatalogoBeneficiosPage.vue'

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
  {
    path: '/cuentas/beneficios',
    name: 'cuentas-beneficios',
    component: CatalogoBeneficiosPage,
  },
]

export default routes