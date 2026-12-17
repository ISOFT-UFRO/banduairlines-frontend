import router from '../index'
import InicioSesionPage from '../../views/cuentas/InicioSesionPage.vue'
import { rutaPerfilPasajero } from './perfilRoutes'
import RegistroPasajeroPage from '../../views/cuentas/RegistroPasajeroPage.vue'
import CatalogoBeneficiosPage from '../../views/cuentas/CatalogoBeneficiosPage.vue'
import BajaCuentaPage from '../../views/cuentas/BajaCuentaPage.vue'
import AdministracionCuentasPage from '../../views/cuentas/AdministracionCuentasPage.vue'
import RecuperacionContrasenaPage from '../../views/cuentas/RecuperacionContrasenaPage.vue'
import { rutaProgramaFrecuente } from './fidelizacionRoutes'
import CambioCorreoPage from '../../views/cuentas/CambioCorreoPage.vue'
import { protegerVista } from '../../utils/cuentas/protegerVista'
import { defineComponent, h } from 'vue'
import type { Component } from 'vue'
import CuentasLayout from '../../components/cuentas/CuentasLayout.vue'
import HistorialPagosPage from '../../views/cuentas/HistorialPagosPage.vue'

// Check-in y Tracking solicitan acceso incluso cuando Cuentas no está montado.
if (typeof window !== 'undefined') {
  const solicitarAcceso = async () => {
    const actual = router.currentRoute.value
    if (actual.path !== '/cuentas/inicio-sesion') {
      await router.push({ name: 'cuentas-inicio-sesion', query: { redirect: actual.fullPath } })
    }
  }
  window.addEventListener('banduairlines:iniciar-sesion', solicitarAcceso)
  import.meta.hot?.dispose(() => window.removeEventListener('banduairlines:iniciar-sesion', solicitarAcceso))
}

function conBarra(vista: Component): Component {
  return defineComponent({
    name: 'RutaCuentasConBarra',
    inheritAttrs: false,
    setup: (_, { attrs }) => () => h(CuentasLayout, { ...attrs, vista }),
  })
}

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
  rutaPerfilPasajero,
  {
    path: '/cuentas/historial-pagos',
    name: 'cuentas-historial-pagos',
    component: protegerVista(HistorialPagosPage, {
      permitir: usuario => usuario.rol === 'PASAJERO',
    }),
  },
  {
    path: '/cuentas/baja',
    name: 'cuentas-baja',
    component: protegerVista(BajaCuentaPage),
  },
  {
    path: '/cuentas/administradores',
    name: 'cuentas-administradores',
    component: protegerVista(AdministracionCuentasPage, {
      permitir: usuario => usuario.rol === 'ADMINISTRADOR',
      tituloSinPermiso: 'Acceso restringido',
      mensajeSinPermiso: 'La gestión de cuentas administrativas está disponible solo para administradores.',
      accionSinPermiso: 'Volver a mi perfil',
      destinoSinPermiso: '/cuentas/perfil',
    }),
  },
  rutaProgramaFrecuente,
  {
    path: '/cuentas/cambio-correo',
    name: 'cuentas-cambio-correo',
    component: protegerVista(CambioCorreoPage),
  },
  {
    path: '/cuentas/recuperar-contrasena',
    name: 'cuentas-recuperar-contrasena',
    component: RecuperacionContrasenaPage,
    props: { codigo: null },
  },
  {
    path: '/restablecer-contrasena',
    name: 'cuentas-restablecer-contrasena',
    component: RecuperacionContrasenaPage,
    props: ({ query }: { query: Record<string, unknown> }) => ({
      codigo: typeof query.codigoRecuperacion === 'string' ? query.codigoRecuperacion : '',
    }),
  },
]

export default routes.map(ruta => ({ ...ruta, component: conBarra(ruta.component) }))
