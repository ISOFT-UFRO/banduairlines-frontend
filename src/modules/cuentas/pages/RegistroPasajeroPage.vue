<script setup lang="ts">
import { ref } from 'vue'
import RegistroPasajeroView from '../views/RegistroPasajeroView.vue'
import { ErrorApi } from '../services/httpClient'
import { registrarPasajero, type SolicitudRegistroPasajero } from '../services/registroService'
const enviando = ref(false)
const errorServidor = ref<string | null>(null)
const errorCorreoServidor = ref<string | null>(null)
const mensajeExito = ref<string | null>(null)
async function registrar(datos: SolicitudRegistroPasajero) {
  if (enviando.value) return
  enviando.value = true
  errorServidor.value = null
  errorCorreoServidor.value = null
  mensajeExito.value = null
  try {
    await registrarPasajero(datos)
    mensajeExito.value = 'Tu cuenta fue creada. Ya puedes iniciar sesión.'
  } catch (error) {
    if (error instanceof ErrorApi && error.status === 409) {
      errorCorreoServidor.value = 'Ya existe una cuenta asociada a ese correo electrónico.'
    } else if (error instanceof ErrorApi) {
      errorServidor.value = error.message
    } else {
      errorServidor.value = 'No se pudo crear la cuenta. Inténtalo nuevamente.'
    }
  } finally {
    enviando.value = false
  }
}
function limpiarErrorCorreo() {
  errorCorreoServidor.value = null
}
</script>
<template>
  <RegistroPasajeroView
    :enviando="enviando"
    :error-servidor="errorServidor"
    :error-correo-servidor="errorCorreoServidor"
    :mensaje-exito="mensajeExito"
    @registrar="registrar"
    @limpiar-error-correo="limpiarErrorCorreo"
  />
</template>
