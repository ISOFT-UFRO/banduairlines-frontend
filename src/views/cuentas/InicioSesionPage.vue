<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ref, watch } from 'vue'
import { listarAdministradores } from '../../services/cuentas/administracionCuentasService'
import InicioSesionView from './InicioSesionView.vue'
import { ErrorApi } from '../../services/cuentas/httpClient'
import {
  iniciarSesion, cerrarSesion, usuarioActual, avisoSesion, cerrandoSesion, renovandoSesion,
  type SolicitudInicioSesion, type UsuarioSesion,
} from '../../services/cuentas/inicioSesionService'

const router = useRouter()
const emit = defineEmits<{
  sesionIniciada: [usuario: UsuarioSesion]
  crearCuenta: []
}>()
const enviando = ref(false)
const errorServidor = ref('')
const bajaCompletada = ref(router.options.history.state.bajaCompletada === true)
const mostrarAviso = ref(true)
watch(avisoSesion, aviso => { mostrarAviso.value = Boolean(aviso) })
const puedeAdministrar = ref(false)
const verificandoPermiso = ref(false)
const mensajePermiso = ref('')

async function comprobarPermisoAdministracion(usuario: UsuarioSesion | undefined) {
  puedeAdministrar.value = false
  mensajePermiso.value = ''
  verificandoPermiso.value = false
  if (usuario?.rol !== 'ADMINISTRADOR') return

  verificandoPermiso.value = true
  try {
    await listarAdministradores(0, 1)
    if (usuarioActual.value?.idUsuario === usuario.idUsuario) puedeAdministrar.value = true
  } catch (error) {
    if (usuarioActual.value?.idUsuario !== usuario.idUsuario) return
    if (error instanceof ErrorApi && (error.status === 401 || error.code === 'NO_AUTENTICADO')) {
      // El servicio de sesión gestiona el vencimiento y publica el aviso de retorno.
      return
    }
    if (error instanceof ErrorApi && error.status === 403 && error.code === 'ACCESO_DENEGADO') {
      mensajePermiso.value = 'La gestión de administradores está disponible solo para el primer administrador.'
    } else {
      mensajePermiso.value = 'No se pudo comprobar el acceso a la gestión de administradores.'
    }
  } finally {
    if (usuarioActual.value?.idUsuario === usuario.idUsuario) verificandoPermiso.value = false
  }
}

watch(
  [() => usuarioActual.value?.idUsuario, () => usuarioActual.value?.rol],
  () => { void comprobarPermisoAdministracion(usuarioActual.value) },
  { immediate: true },
)

async function salir() {
  try {
    await cerrarSesion()
  } catch {
    // El servicio mantiene el aviso y limpia la sesión local si el servidor no confirma.
    errorServidor.value = ''
  }
}

async function acceder(datos: SolicitudInicioSesion) {
  if (enviando.value || usuarioActual.value) return
  enviando.value = true
  errorServidor.value = ''
  try {
    const usuario = await iniciarSesion(datos)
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
  void router.push(ruta)
}
</script>

<template>
  <InicioSesionView
    :enviando="enviando"
    :autenticado="!!usuarioActual"
    :error-servidor="errorServidor"
    @acceder="acceder"
    @editar="errorServidor = ''; mostrarAviso = false; bajaCompletada = false"
    @crear-cuenta="emit('crearCuenta')"
    @recuperar-contrasena="navegar('/cuentas/recuperar-contrasena')"
  >
    <template #titulo>{{ usuarioActual ? 'Hola, ' + usuarioActual.nombres : 'Bienvenido de nuevo' }}</template>
    <template #aviso>
      <p v-if="bajaCompletada && !usuarioActual" role="status">Cuenta desactivada. Tus datos personales fueron anonimizados y los registros asociados se conservaron.</p>
      <p v-if="avisoSesion && mostrarAviso && !enviando && !errorServidor" role="status">{{ avisoSesion }}</p>
    </template>
    <template #sesion>
      <p role="status" aria-live="polite">
        {{ cerrandoSesion ? 'Cerrando sesión…' : renovandoSesion ? 'Renovando sesión…' : 'Tu cuenta está lista para tu próximo viaje.' }}
      </p>
      <p v-if="verificandoPermiso" role="status">Verificando permisos de administración…</p>
      <p v-else-if="mensajePermiso" role="status">{{ mensajePermiso }}</p>
      <nav class="acciones-cuenta" aria-label="Opciones de cuenta">
        <button type="button" :disabled="cerrandoSesion" @click="navegar('/cuentas/cambio-correo')">Actualizar correo</button>
        <button type="button" :disabled="cerrandoSesion" @click="navegar('/cuentas/perfil')">Mi perfil</button>
        <button type="button" :disabled="cerrandoSesion" @click="navegar('/cuentas/baja')">Dar de baja mi cuenta</button>
        <button v-if="puedeAdministrar" type="button" :disabled="cerrandoSesion" @click="navegar('/cuentas/administradores')">Administrar cuentas de administrador</button>
        <button v-if="usuarioActual?.rol === 'PASAJERO'" type="button" :disabled="cerrandoSesion" @click="navegar('/cuentas/fidelizacion')">Viajero frecuente</button>
        <button class="salir" type="button" :disabled="cerrandoSesion" @click="salir">
          {{ cerrandoSesion ? 'Cerrando sesión…' : 'Cerrar sesión' }}
        </button>
      </nav>
    </template>
  </InicioSesionView>
</template>

<style scoped>
.acciones-cuenta { display: grid; gap: 12px; }
p { margin: 0; color: #151515; }
button { min-height: 48px; padding: 8px 16px; border: 1px solid #005be7; border-radius: 10px; background: white; color: #005be7; font: 18px Inter, 'Segoe UI', sans-serif; cursor: pointer; }
button.salir { background: #005be7; color: white; }
button:hover:enabled { background: #00378a; color: white; }
button:disabled { cursor: wait; opacity: .7; }
:focus-visible { outline: 2px solid #00378a; outline-offset: 3px; }
</style>
