<script setup lang="ts">
import { useRoute } from 'vue-router'
import { onBeforeUnmount, ref, watch } from 'vue'
import RecuperacionContrasenaView from './RecuperacionContrasenaView.vue'
import { ErrorApi } from '../../services/cuentas/httpClient'
import {
  solicitarRecuperacion, validarEnlace, restablecerContrasena, type NuevaContrasena,
} from '../../services/cuentas/recuperacionService'

const rutaActual = useRoute()
const props = defineProps<{ codigo?: string | null }>()
const emit = defineEmits<{ iniciarSesion: [] }>()
const estado = ref<'solicitud' | 'enviado' | 'reenviado' | 'validando' | 'nueva' | 'actualizada' | 'invalido'>('solicitud')
const correo = ref('')
const ocupado = ref(false)
const error = ref('')
const motivo = ref('')
let codigo = ''
let controlador = new AbortController()

function invalidar(mensaje = 'El enlace no es válido.') {
  estado.value = 'invalido'
  motivo.value = mensaje
  codigo = ''
}

async function ejecutar(accion: (signal: AbortSignal) => Promise<void>) {
  if (ocupado.value) return
  const { signal } = controlador
  ocupado.value = true
  error.value = ''
  try {
    await accion(signal)
  } catch (e) {
    if (signal.aborted) return
    if (e instanceof ErrorApi) {
      if (e.code === 'CODIGO_RECUPERACION_UTILIZADO') return invalidar('El enlace ya fue utilizado.')
      if (e.status === 410) return invalidar('El enlace venció.')
      if (e.code === 'CODIGO_RECUPERACION_INVALIDO') return invalidar()
      if (e.status === 400 && estado.value === 'validando') return invalidar()
      if (e.status === 400) error.value = 'Revisa los datos ingresados.'
      if (e.status === 429) error.value = 'Espera unos minutos antes de volver a intentarlo.'
      if (e.status === 0) error.value = 'Revisa tu conexión e inténtalo de nuevo.'
    }
    if (!error.value) error.value = 'No pudimos completar la operación. Inténtalo de nuevo.'
  } finally {
    if (!signal.aborted) ocupado.value = false
  }
}

function enviar(destino: string) {
  const reenvio = estado.value === 'enviado' || estado.value === 'reenviado'
  return ejecutar(async signal => {
    await solicitarRecuperacion(destino, signal)
    if (signal.aborted) return
    correo.value = destino
    estado.value = reenvio ? 'reenviado' : 'enviado'
  })
}

function validar() {
  if (!/^[A-Za-z0-9_-]+$/.test(codigo)) return invalidar()
  estado.value = 'validando'
  return ejecutar(async signal => {
    const valido = await validarEnlace(codigo, signal)
    if (signal.aborted) return
    if (!valido) return invalidar()
    estado.value = 'nueva'
  })
}

function guardar(datos: NuevaContrasena) {
  if (estado.value !== 'nueva') return
  return ejecutar(async signal => {
    await restablecerContrasena(codigo, datos, signal)
    if (signal.aborted) return
    codigo = ''
    estado.value = 'actualizada'
  })
}

function iniciar(valor: string | null) {
  controlador.abort()
  controlador = new AbortController()
  ocupado.value = false
  error.value = ''
  correo.value = ''
  codigo = valor ?? ''
  if (valor === null) estado.value = 'solicitud'
  else validar()
}

watch(() => {
  if (props.codigo !== undefined) return props.codigo
  if (rutaActual.name !== 'cuentas-restablecer-contrasena') return null
  const codigoRuta = rutaActual.query.codigoRecuperacion
  return typeof codigoRuta === 'string' ? codigoRuta : ''
}, iniciar, { immediate: true })
onBeforeUnmount(() => controlador.abort())
</script>

<template>
  <RecuperacionContrasenaView
    :estado="estado" :correo="correo" :ocupado="ocupado" :error="error" :motivo="motivo"
    @solicitar="enviar" @guardar="guardar" @reintentar="validar"
    @reiniciar="iniciar(null)" @iniciar-sesion="emit('iniciarSesion')" @editar="error = ''"
  />
</template>
