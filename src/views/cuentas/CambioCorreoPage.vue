<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ErrorApi } from '../../services/cuentas/httpClient'
import {
  cancelarCambioCorreo,
  confirmarCambioCorreo,
  solicitarCambioCorreo,
  type SolicitudCambioCorreo,
} from '../../services/cuentas/cambioCorreoService'
import { actualizarCorreoSesion, limpiarSesionLocal, obtenerSesion } from '../../services/cuentas/inicioSesionService'
import CambioCorreoView from './CambioCorreoView.vue'

const sesionInicial = obtenerSesion()
const sesionVigente = Boolean(sesionInicial)
const correoActual = ref(sesionInicial?.usuario.correo ?? '')
const correoNuevo = ref('')
const codigo = ref('')
const estado = ref<'correo' | 'codigo' | 'actualizado'>('correo')
const solicitud = ref<SolicitudCambioCorreo | null>(null)
const errorGeneral = ref('')
const errorCorreo = ref('')
const errorCodigo = ref('')
const mensajeEstado = ref('')
const enviando = ref(false)
const confirmando = ref(false)
const cancelando = ref(false)
const ocupado = computed(() => enviando.value || confirmando.value || cancelando.value)

function navegar(ruta: string, reemplazar = false) {
  if (reemplazar) window.history.replaceState({}, '', ruta)
  else window.history.pushState({}, '', ruta)
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function redirigirInicioSesion() {
  window.location.replace('/cuentas/inicio-sesion')
}

onMounted(() => {
  if (!sesionVigente) redirigirInicioSesion()
})

function manejarError(error: unknown) {
  if (!obtenerSesion() || (error instanceof ErrorApi && (error.status === 401 || error.code === 'NO_AUTENTICADO'))) {
    limpiarSesionLocal()
    redirigirInicioSesion()
    return
  }

  if (!(error instanceof ErrorApi)) {
    errorGeneral.value = error instanceof Error
      ? error.message
      : 'No se pudo completar el cambio de correo.'
    return
  }

  if (error.code === 'CORREO_YA_REGISTRADO') {
    errorCorreo.value = 'Ese correo ya está asociado a otra cuenta.'
  } else if (error.code === 'CODIGO_INCORRECTO') {
    errorCodigo.value = 'El código no coincide. Revísalo e inténtalo de nuevo.'
  } else if (error.code === 'CODIGO_VENCIDO' || error.status === 410) {
    errorGeneral.value = 'El código venció. Solicita uno nuevo para continuar.'
  } else if (error.code === 'SOLICITUD_NO_ENCONTRADA' || error.status === 404) {
    errorGeneral.value = 'La solicitud ya no está disponible. Solicita un código nuevo.'
  } else if (error.status === 403) {
    errorGeneral.value = 'Tu cuenta no tiene permiso para cambiar el correo.'
  } else if (error.status === 0) {
    errorGeneral.value = 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
  } else if (error.code === 'SERVICIO_EXTERNO' || error.status === 502) {
    errorGeneral.value = 'El servicio de correo no está disponible. Inténtalo nuevamente más tarde.'
  } else if (error.details?.length) {
    errorGeneral.value = [...new Set(error.details.map(({ mensaje }) => mensaje.trim()).filter(Boolean))].join(' ')
      || 'Revisa los datos ingresados.'
  } else {
    errorGeneral.value = error.message || 'No se pudo completar el cambio de correo.'
  }
}

function limpiarErrores() {
  errorGeneral.value = ''
  errorCorreo.value = ''
  errorCodigo.value = ''
  mensajeEstado.value = ''
}

function editarCorreo(valor: string) {
  correoNuevo.value = valor
  errorCorreo.value = ''
  errorGeneral.value = ''
}

function editarCodigo(valor: string) {
  codigo.value = valor.replace(/\D/g, '').slice(0, 6)
  errorCodigo.value = ''
  errorGeneral.value = ''
}

function validarCorreo(mensaje: string) {
  errorCorreo.value = mensaje
  errorGeneral.value = ''
}

async function solicitar(valor = correoNuevo.value) {
  if (ocupado.value || estado.value === 'actualizado') return
  if (!obtenerSesion()) {
    limpiarSesionLocal()
    redirigirInicioSesion()
    return
  }

  const nuevoCorreo = valor.trim().toLowerCase()
  if (nuevoCorreo === correoActual.value.trim().toLowerCase()) {
    errorCorreo.value = 'Ingresa un correo distinto al que ya está asociado a tu cuenta.'
    return
  }

  enviando.value = true
  limpiarErrores()
  try {
    const respuesta = await solicitarCambioCorreo(nuevoCorreo)
    solicitud.value = respuesta
    correoNuevo.value = nuevoCorreo
    codigo.value = ''
    estado.value = 'codigo'
    mensajeEstado.value = 'Enviamos un nuevo código al correo indicado.'
  } catch (error) {
    manejarError(error)
  } finally {
    enviando.value = false
  }
}

async function confirmar() {
  if (ocupado.value || !solicitud.value || estado.value !== 'codigo') return
  if (!/^\d{6}$/.test(codigo.value)) {
    errorCodigo.value = 'Ingresa los seis dígitos del código.'
    return
  }

  confirmando.value = true
  limpiarErrores()
  try {
    const respuesta = await confirmarCambioCorreo(solicitud.value.idSolicitud, codigo.value)
    actualizarCorreoSesion(respuesta.correo)
    correoActual.value = respuesta.correo
    solicitud.value = null
    codigo.value = ''
    estado.value = 'actualizado'
    mensajeEstado.value = 'El correo de tu cuenta se actualizó correctamente.'
  } catch (error) {
    manejarError(error)
  } finally {
    confirmando.value = false
  }
}

async function cancelar() {
  if (ocupado.value || !solicitud.value) return

  cancelando.value = true
  limpiarErrores()
  try {
    await cancelarCambioCorreo(solicitud.value.idSolicitud)
    solicitud.value = null
    codigo.value = ''
    estado.value = 'correo'
    mensajeEstado.value = 'La solicitud se canceló. Tu correo actual no cambió.'
  } catch (error) {
    manejarError(error)
  } finally {
    cancelando.value = false
  }
}

function volver() {
  navegar('/cuentas/inicio-sesion')
}
</script>

<template>
  <CambioCorreoView
    v-if="sesionVigente"
    :estado="estado"
    :correo-actual="correoActual"
    :correo-nuevo="correoNuevo"
    :codigo="codigo"
    :solicitud="solicitud"
    :error-general="errorGeneral"
    :error-correo="errorCorreo"
    :error-codigo="errorCodigo"
    :mensaje-estado="mensajeEstado"
    :enviando="enviando"
    :confirmando="confirmando"
    :cancelando="cancelando"
    @editar-correo="editarCorreo"
    @editar-codigo="editarCodigo"
    @solicitar="solicitar"
    @validar-correo="validarCorreo"
    @confirmar="confirmar"
    @reenviar="solicitar()"
    @cancelar="cancelar"
    @volver="volver"
  />
</template>
