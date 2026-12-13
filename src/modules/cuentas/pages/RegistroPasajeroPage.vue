<script setup lang="ts">
import { ref } from 'vue'
import RegistroPasajeroView from '../views/RegistroPasajeroView.vue'
import { ErrorApi, type DetalleErrorApi } from '../services/httpClient'
import { registrarPasajero, type SolicitudRegistroPasajero } from '../services/registroService'

type CampoRegistroPasajero = keyof SolicitudRegistroPasajero

const enviando = ref(false)
const errorServidor = ref<string | null>(null)
const errorCorreoServidor = ref<string | null>(null)
const erroresCamposServidor = ref<Partial<Record<CampoRegistroPasajero, string>>>({})
const mensajeExito = ref<string | null>(null)

const camposFormulario: Record<string, CampoRegistroPasajero | undefined> = {
  nombres: 'nombres',
  apellidos: 'apellidos',
  correo: 'correo',
  contrasena: 'contrasena',
  confirmacionContrasena: 'confirmacionContrasena',
}

async function registrar(datos: SolicitudRegistroPasajero) {
  if (enviando.value) return

  enviando.value = true
  errorServidor.value = null
  errorCorreoServidor.value = null
  erroresCamposServidor.value = {}
  mensajeExito.value = null

  try {
    await registrarPasajero(datos)
    mensajeExito.value = 'Tu cuenta fue creada. Ya puedes iniciar sesión.'
  } catch (error) {
    if (!(error instanceof ErrorApi)) {
      errorServidor.value = 'No se pudo crear la cuenta. Inténtalo nuevamente.'
      return
    }

    if (error.code === 'CORREO_YA_REGISTRADO') {
      errorCorreoServidor.value = 'Ya existe una cuenta asociada a ese correo electrónico.'
      return
    }

    const detalles = error.details ?? []
    errorServidor.value = mapearErroresServidor(detalles) ? null : error.message
  } finally {
    enviando.value = false
  }
}

function mapearErroresServidor(detalles: DetalleErrorApi[]): boolean {
  let hayCampoSinMapear = false

  for (const detalle of detalles) {
    const campo = camposFormulario[detalle.campo]
    if (!campo) {
      hayCampoSinMapear = true
      continue
    }

    const mensajeExistente = erroresCamposServidor.value[campo]
    erroresCamposServidor.value[campo] = mensajeExistente
      ? mensajeExistente + ' ' + detalle.mensaje
      : detalle.mensaje
  }

  return detalles.length > 0 && !hayCampoSinMapear
}

function limpiarErrorCampo(campo: CampoRegistroPasajero) {
  delete erroresCamposServidor.value[campo]
  errorServidor.value = null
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
    :errores-servidor="erroresCamposServidor"
    :mensaje-exito="mensajeExito"
    @registrar="registrar"
    @limpiar-error-correo="limpiarErrorCorreo"
    @limpiar-error-servidor="limpiarErrorCampo"
  />
</template>
