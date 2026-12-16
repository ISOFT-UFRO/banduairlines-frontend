import { defineComponent, h, type Component } from 'vue'
import AccesoCuentaView from '../../views/cuentas/AccesoCuentaView.vue'
import { obtenerSesion, type UsuarioSesion } from '../../services/cuentas/inicioSesionService'

interface OpcionesProteccion {
  permitir?: (usuario: UsuarioSesion) => boolean
  propsPagina?: Record<string, unknown>
  tituloSinPermiso?: string
  mensajeSinPermiso?: string
  accionSinPermiso?: string
  destinoSinPermiso?: string
}

export function protegerVista(pagina: Component, opciones: OpcionesProteccion = {}): Component {
  return defineComponent({
    name: 'VistaProtegidaCuentas',
    inheritAttrs: false,
    setup(_, { attrs }) {
      return () => {
        const sesion = obtenerSesion()
        const tienePermiso = Boolean(sesion && (!opciones.permitir || opciones.permitir(sesion.usuario)))

        if (sesion && tienePermiso) {
          return h(pagina, { ...attrs, ...opciones.propsPagina })
        }

        const tieneSesion = Boolean(sesion)
        return h(AccesoCuentaView, {
          titulo: tieneSesion ? opciones.tituloSinPermiso ?? 'Acceso restringido' : 'Inicia sesión para continuar',
          mensaje: tieneSesion
            ? opciones.mensajeSinPermiso ?? 'Tu cuenta no tiene permiso para acceder a esta sección.'
            : 'Inicia sesión para acceder a esta sección de tu cuenta.',
          accion: tieneSesion ? opciones.accionSinPermiso ?? 'Volver a mi perfil' : 'Ir al inicio de sesión',
          destino: tieneSesion ? opciones.destinoSinPermiso ?? '/cuentas/perfil' : '/cuentas/inicio-sesion',
        })
      }
    },
  })
}
