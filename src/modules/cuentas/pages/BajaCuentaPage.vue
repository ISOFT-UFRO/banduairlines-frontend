<script setup lang="ts">
import { ref } from 'vue'
import { ErrorApi } from '../services/httpClient'
import { limpiarSesionLocal, obtenerSesion } from '../services/inicioSesionService'
import { solicitarBajaCuenta } from '../services/bajaCuentaService'
import BajaCuentaView from '../views/BajaCuentaView.vue'

const enviando = ref(false)
const completada = ref(false)
const errorServidor = ref('')
const errorContrasena = ref('')

async function confirmar(datos: { contrasenaActual: string }) {
  if (enviando.value || completada.value) return
  if (!obtenerSesion()) {
    errorServidor.value = 'Tu sesión expiró. Inicia sesión de nuevo antes de solicitar la baja.'
    return
  }
  enviando.value = true
  errorServidor.value = ''
  errorContrasena.value = ''
  try {
    await solicitarBajaCuenta(datos)
    limpiarSesionLocal()
    completada.value = true
  } catch (error) {
    if (error instanceof ErrorApi && error.code === 'CONTRASENA_ACTUAL_INCORRECTA') {
      errorContrasena.value = 'La contraseña actual no coincide.'
    } else if (error instanceof ErrorApi && error.details?.length) {
      const errorCampo = error.details.find((detalle) => ['contrasenaactual', 'contrasena'].includes(detalle.campo.toLowerCase()))
      if (errorCampo) errorContrasena.value = errorCampo.mensaje
      else errorServidor.value = error.message
    } else if (error instanceof ErrorApi && error.status === 401) {
      errorServidor.value = 'Tu sesión ya no está vigente. Inicia sesión de nuevo antes de solicitar la baja.'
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
  <BajaCuentaView
    :enviando="enviando"
    :completada="completada"
    :error-servidor="errorServidor"
    :error-contrasena="errorContrasena"
    @confirmar="confirmar"
    @cancelar="cancelar"
    @volver-login="volverLogin"
  />
</template>
