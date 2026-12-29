<script setup lang="ts">
import { useRouter } from 'vue-router'
import { onMounted, ref, watch } from 'vue'
import InicioSesionView from './InicioSesionView.vue'
import { ErrorApi } from '../../services/cuentas/httpClient'
import {
  iniciarSesion, usuarioActual, avisoSesion,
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

onMounted(() => {
  if (usuarioActual.value) emit('sesionIniciada', usuarioActual.value)
})

watch(usuarioActual, usuario => {
  if (usuario && !enviando.value) emit('sesionIniciada', usuario)
})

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
    v-if="!usuarioActual"
    :error-servidor="errorServidor"
    @acceder="acceder"
    @editar="errorServidor = ''; mostrarAviso = false; bajaCompletada = false"
    @crear-cuenta="emit('crearCuenta')"
    @recuperar-contrasena="navegar('/cuentas/recuperar-contrasena')"
  >
    <template #aviso>
      <p v-if="bajaCompletada && !usuarioActual" role="status">Cuenta desactivada. Tus datos personales fueron anonimizados y los registros asociados se conservaron.</p>
      <p v-if="avisoSesion && mostrarAviso && !enviando && !errorServidor" role="status">{{ avisoSesion }}</p>
    </template>
  </InicioSesionView>
</template>

<style scoped>
p { margin: 0; color: var(--color-text-primary); }
</style>
