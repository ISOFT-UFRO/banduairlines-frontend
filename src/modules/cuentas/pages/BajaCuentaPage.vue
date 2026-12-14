<script setup lang="ts">
import { computed, ref } from 'vue'
import { ErrorApi } from '../services/httpClient'
import { limpiarSesionLocal, usuarioActual } from '../services/inicioSesionService'
import { usarRetornoPorSesion } from '../composables/usarRetornoPorSesion'
import { solicitarBajaCuenta } from '../services/bajaCuentaService'
import BajaCuentaView from '../views/BajaCuentaView.vue'
import AccesoCuentaView from '../views/AccesoCuentaView.vue'

const enviando = ref(false)
const completada = ref(false)
const sesionVigente = computed(() => Boolean(usuarioActual.value))
const sesionExpirada = ref(false)
const errorServidor = ref('')
const errorContrasena = ref('')
const emit = defineEmits<{ sesionTerminada: [] }>()
usarRetornoPorSesion()

async function confirmar(datos: { contrasenaActual: string }) {
  if (enviando.value || completada.value) return
  if (!usuarioActual.value) {
    sesionExpirada.value = true
    return
  }
  enviando.value = true
  errorServidor.value = ''
  errorContrasena.value = ''
  try {
    await solicitarBajaCuenta(datos)
    limpiarSesionLocal()
    completada.value = true
    emit('sesionTerminada')
  } catch (error) {
    if (!usuarioActual.value || (error instanceof ErrorApi && (error.status === 401 || error.code === 'NO_AUTENTICADO'))) {
      if (usuarioActual.value) limpiarSesionLocal()
      sesionExpirada.value = true
    } else if (error instanceof ErrorApi && error.code === 'CONTRASENA_ACTUAL_INCORRECTA') {
      errorContrasena.value = 'La contraseña actual no coincide.'
    } else if (error instanceof ErrorApi && error.details?.length) {
      const mensajesContrasena: string[] = []
      const mensajesGenerales: string[] = []

      for (const detalle of error.details) {
        const campo = detalle.campo
          .normalize('NFD')
          .replace(/\p{Diacritic}/gu, '')
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
        if (['contrasenaactual', 'contrasena', 'currentpassword', 'password'].includes(campo)) {
          mensajesContrasena.push(detalle.mensaje)
        } else if (detalle.mensaje.trim()) {
          mensajesGenerales.push(detalle.mensaje.trim())
        }
      }

      if (mensajesContrasena.length) {
        errorContrasena.value = [...new Set(mensajesContrasena)].join(' ')
      }
      if (mensajesGenerales.length) {
        errorServidor.value = [...new Set(mensajesGenerales)].join(' ')
      } else if (!mensajesContrasena.length) {
        errorServidor.value = error.message
      }
    } else if (error instanceof ErrorApi && error.status === 403) {
      errorServidor.value = 'El servidor rechazó la solicitud. Revisa los permisos de tu cuenta.'
    } else {
      errorServidor.value = 'No se pudo confirmar la baja. La cuenta no se considera desactivada; inténtalo de nuevo.'
    }
  } finally {
    enviando.value = false
  }
}

function navegarLogin() {
  window.history.pushState({}, '', '/cuentas/inicio-sesion')
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function cancelar() {
  navegarLogin()
}

function volverLogin() {
  navegarLogin()
}
</script>

<template>
  <AccesoCuentaView
    v-if="!completada && !sesionVigente"
    :titulo="sesionExpirada ? 'Tu sesión venció' : 'Inicia sesión para continuar'"
    :mensaje="sesionExpirada
      ? 'Inicia sesión de nuevo antes de solicitar la baja de tu cuenta.'
      : 'Inicia sesión para acceder a la baja de tu cuenta.'"
    :accion="sesionExpirada ? 'Ir al inicio de sesión' : 'Iniciar sesión'"
    destino="/cuentas/inicio-sesion"
  />
  <BajaCuentaView
    v-else
    :enviando="enviando"
    :completada="completada"
    :error-servidor="errorServidor"
    :error-contrasena="errorContrasena"
    @confirmar="confirmar"
    @cancelar="cancelar"
    @volver-login="volverLogin"
  />
</template>
