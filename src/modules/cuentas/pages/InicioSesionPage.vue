<script setup lang="ts">
import { ref } from 'vue'
import { listarAdministradores } from '../services/administracionCuentasService'
import InicioSesionView from '../views/InicioSesionView.vue'
import { ErrorApi } from '../services/httpClient'
import { iniciarSesion, limpiarSesionLocal, obtenerSesion, type SolicitudInicioSesion, type UsuarioSesion } from '../services/inicioSesionService'

const emit = defineEmits<{
  sesionIniciada: [usuario: UsuarioSesion]
  crearCuenta: []
}>()
const enviando = ref(false)
const errorServidor = ref('')
const sesionExistente = obtenerSesion()
const autenticado = ref(Boolean(sesionExistente))
const usuarioActual = ref<UsuarioSesion | null>(sesionExistente?.usuario ?? null)

const puedeAdministrar = ref(false)
const verificandoPermiso = ref(false)
const mensajePermiso = ref('')

async function comprobarPermisoAdministracion(usuario: UsuarioSesion | null) {
  puedeAdministrar.value = false
  mensajePermiso.value = ''
  if (usuario?.rol !== 'ADMINISTRADOR') return

  verificandoPermiso.value = true
  try {
    await listarAdministradores(0, 1)
    puedeAdministrar.value = true
  } catch (error) {
    if (error instanceof ErrorApi && (error.status === 401 || error.code === 'NO_AUTENTICADO')) {
      limpiarSesionLocal()
      usuarioActual.value = null
      autenticado.value = false
      puedeAdministrar.value = false
      mensajePermiso.value = ''
    } else if (error instanceof ErrorApi && error.status === 403 && error.code === 'ACCESO_DENEGADO') {
      mensajePermiso.value = 'La gestión de administradores está disponible solo para el primer administrador.'
    } else {
      mensajePermiso.value = 'No se pudo comprobar el acceso a la gestión de administradores.'
    }
  } finally {
    verificandoPermiso.value = false
  }
}

if (sesionExistente) void comprobarPermisoAdministracion(sesionExistente.usuario)

async function acceder(datos: SolicitudInicioSesion) {
  if (enviando.value || autenticado.value) return
  enviando.value = true
  errorServidor.value = ''
  try {
    const usuario = await iniciarSesion(datos)
    usuarioActual.value = usuario
    autenticado.value = true
    void comprobarPermisoAdministracion(usuario)
    emit('sesionIniciada', usuario)
  } catch (error) {
    const mensajes: Record<number, string> = {
      0: 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
      400: 'Revisa el correo y la contraseña.',
      401: 'Correo o contraseña incorrectos.',
      429: 'Demasiados intentos. Espera unos minutos antes de volver a intentarlo.',
    }
    errorServidor.value = (error instanceof ErrorApi && mensajes[error.status])
      || 'No se pudo iniciar sesión. Inténtalo de nuevo.'
  } finally {
    enviando.value = false
  }
}

function navegar(ruta: string) {
  window.history.pushState({}, '', ruta)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
</script>

<template>
  <InicioSesionView
    :enviando="enviando"
    :autenticado="autenticado"
    :error-servidor="errorServidor"
    @acceder="acceder"
    @editar="errorServidor = ''"
    @crear-cuenta="emit('crearCuenta')"
    @recuperar-contrasena="navegar('/cuentas/recuperar-contrasena')"
  />
  <nav v-if="autenticado" class="acciones-cuenta" aria-label="Opciones de cuenta">
    <button type="button" @click="navegar('/cuentas/cambio-correo')">Actualizar correo</button>
    <button type="button" @click="navegar('/cuentas/perfil')">Mi perfil</button>
    <button type="button" @click="navegar('/cuentas/baja')">Dar de baja mi cuenta</button>
    <button v-if="puedeAdministrar" type="button" @click="navegar('/cuentas/administradores')">Administrar cuentas de administrador</button>
    <button v-if="usuarioActual?.rol === 'PASAJERO'" type="button" @click="navegar('/cuentas/fidelizacion')">Viajero frecuente</button>
  </nav>
  <p v-if="autenticado && verificandoPermiso" role="status">Verificando el acceso a la gestión de administradores…</p>
  <p v-else-if="autenticado && mensajePermiso" role="status">{{ mensajePermiso }}</p>
</template>

<style scoped>
.acciones-cuenta { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; padding: 16px; background: #d9d9d9; }
button { min-height: 44px; padding: 8px 16px; border: 1px solid #005be7; border-radius: 10px; background: white; color: #005be7; font: 16px Inter, 'Segoe UI', sans-serif; cursor: pointer; }
button:hover { background: #005be7; color: white; }
:focus-visible { outline: 2px solid #00378a; outline-offset: 3px; }
</style>
