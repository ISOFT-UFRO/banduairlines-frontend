<script setup lang="ts">
import { ref } from 'vue'
import InicioSesionView from '../views/InicioSesionView.vue'
import { ErrorApi } from '../services/httpClient'
import { iniciarSesion, obtenerSesion, type SolicitudInicioSesion, type UsuarioSesion } from '../services/inicioSesionService'

const emit = defineEmits<{
  sesionIniciada: [usuario: UsuarioSesion]
  crearCuenta: []
  recuperarContrasena: []
}>()
const enviando = ref(false)
const errorServidor = ref('')
const sesionExistente = obtenerSesion()
const autenticado = ref(Boolean(sesionExistente))
const usuarioActual = ref<UsuarioSesion | null>(sesionExistente?.usuario ?? null)

async function acceder(datos: SolicitudInicioSesion) {
  if (enviando.value || autenticado.value) return
  enviando.value = true
  errorServidor.value = ''
  try {
    const usuario = await iniciarSesion(datos)
    usuarioActual.value = usuario
    autenticado.value = true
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
    @recuperar-contrasena="emit('recuperarContrasena')"
  />
  <nav v-if="autenticado" class="acciones-cuenta" aria-label="Opciones de cuenta">
    <button type="button" @click="navegar('/cuentas/baja')">Dar de baja mi cuenta</button>
    <button v-if="usuarioActual?.rol === 'ADMINISTRADOR'" type="button" @click="navegar('/cuentas/administradores')">Administrar cuentas de administrador</button>
  </nav>
</template>

<style scoped>
.acciones-cuenta { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; padding: 16px; background: #d9d9d9; }
button { min-height: 44px; padding: 8px 16px; border: 1px solid #005be7; border-radius: 10px; background: white; color: #005be7; font: 16px Inter, 'Segoe UI', sans-serif; cursor: pointer; }
button:hover { background: #005be7; color: white; }
:focus-visible { outline: 2px solid #00378a; outline-offset: 3px; }
</style>
