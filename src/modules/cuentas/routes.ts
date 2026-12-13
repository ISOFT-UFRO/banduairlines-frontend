import InicioSesionPage from './pages/InicioSesionPage.vue'
import RegistroPasajeroPage from './pages/RegistroPasajeroPage.vue'
import BajaCuentaPage from './pages/BajaCuentaPage.vue'
import AdministracionCuentasPage from './pages/AdministracionCuentasPage.vue'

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
    path: '/cuentas/baja',
    name: 'cuentas-baja',
    component: BajaCuentaPage,
  },
  {
    path: '/cuentas/administradores',
    name: 'cuentas-administradores',
    component: AdministracionCuentasPage,
  },
]

export default routes
