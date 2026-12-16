<script setup lang="ts">
import { ref } from 'vue'
import RegistroPasajeroView from './RegistroPasajeroView.vue'
import { ErrorApi, type DetalleErrorApi } from '../../services/cuentas/httpClient'
import { registrarPasajero, type SolicitudRegistroPasajero } from '../../services/cuentas/registroService'

type CampoRegistroPasajero = keyof SolicitudRegistroPasajero

const enviando = ref(false)
const errorServidor = ref<string | null>(null)
const errorCorreoServidor = ref<string | null>(null)
const erroresCamposServidor = ref<Partial<Record<CampoRegistroPasajero, string>>>({})
const mensajeExito = ref<string | null>(null)

const camposFormulario: Record<string, CampoRegistroPasajero | undefined> = {
  nombres: 'nombres',
  nombre: 'nombres',
  firstname: 'nombres',
  apellidos: 'apellidos',
  apellido: 'apellidos',
  lastname: 'apellidos',
  surname: 'apellidos',
  correo: 'correo',
  correoelectronico: 'correo',
  email: 'correo',
  emailaddress: 'correo',
  contrasena: 'contrasena',
  password: 'contrasena',
  confirmacioncontrasena: 'confirmacionContrasena',
  confirmarcontrasena: 'confirmacionContrasena',
  confirmpassword: 'confirmacionContrasena',
  passwordconfirmation: 'confirmacionContrasena',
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
    const mensajesSinCampo = mapearErroresServidor(detalles)
    if (mensajesSinCampo.length) {
      errorServidor.value = [...new Set(mensajesSinCampo)].join(' ')
    } else if (!detalles.length || !Object.keys(erroresCamposServidor.value).length) {
      errorServidor.value = error.message
    }
  } finally {
    enviando.value = false
  }
}

function mapearErroresServidor(detalles: DetalleErrorApi[]): string[] {
  const mensajesSinCampo: string[] = []

  for (const detalle of detalles) {
    const campoNormalizado = detalle.campo
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
    const campo = camposFormulario[campoNormalizado]
    if (!campo) {
      if (detalle.mensaje.trim()) mensajesSinCampo.push(detalle.mensaje.trim())
      continue
    }

    const mensajeExistente = erroresCamposServidor.value[campo]
    erroresCamposServidor.value[campo] = mensajeExistente
      ? mensajeExistente + ' ' + detalle.mensaje
      : detalle.mensaje
  }

  return mensajesSinCampo
}


function limpiarErrorCampo(campo: CampoRegistroPasajero) {
  delete erroresCamposServidor.value[campo]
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
