<script setup lang="ts">
import { ref } from 'vue'
import InicioSesionView from '../views/InicioSesionView.vue'
import { ErrorApi } from '../services/httpClient'
import { iniciarSesion, type SolicitudInicioSesion, type UsuarioSesion } from '../services/inicioSesionService'

const emit = defineEmits<{
  sesionIniciada: [usuario: UsuarioSesion]
  crearCuenta: []
  recuperarContrasena: []
}>()

const enviando = ref(false)
const errorServidor = ref('')
const autenticado = ref(false)

async function acceder(datos: SolicitudInicioSesion) {
  if (enviando.value || autenticado.value) return
  enviando.value = true
  errorServidor.value = ''
  try {
    const usuario = await iniciarSesion(datos)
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
</template>
