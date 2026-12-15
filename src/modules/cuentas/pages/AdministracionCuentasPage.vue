<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ErrorApi } from '../services/httpClient'
import { limpiarSesionLocal, usuarioActual } from '../services/inicioSesionService'
import { usarRetornoPorSesion } from '../composables/usarRetornoPorSesion'
import {
  crearAdministrador,
  desactivarAdministrador,
  listarAdministradores,
  obtenerAdministrador,
  type Administrador,
  type AdministradoresPaginados,
  type SolicitudCrearAdministrador,
} from '../services/administracionCuentasService'
import AdministracionCuentasView from '../views/AdministracionCuentasView.vue'

const paginado = ref<AdministradoresPaginados | null>(null)
const pagina = ref(0)
const cargando = ref(false)
const creando = ref(false)
const cargandoDetalle = ref(false)
const desactivandoId = ref<number | null>(null)
const detalle = ref<Administrador | null>(null)
const errorGeneral = ref('')
const accesoDenegado = ref(false)
const mensajeExito = ref('')
const erroresFormulario = reactive<Record<string, string>>({})
const idUsuarioActual = usuarioActual.value?.idUsuario ?? null
usarRetornoPorSesion()

function limpiarErroresFormulario() {
  Object.keys(erroresFormulario).forEach((campo) => delete erroresFormulario[campo])
}

function limpiarErrorCampo(campo: string) {
  delete erroresFormulario[campo]
  errorGeneral.value = ''
}

function manejarError(error: unknown) {
  if (error instanceof ErrorApi && error.code === 'NO_AUTENTICADO' && error.status !== 401) {
    limpiarSesionLocal()
    window.history.replaceState({}, '', '/cuentas/inicio-sesion')
    window.dispatchEvent(new PopStateEvent('popstate'))
    return
  }
  if (!usuarioActual.value || (error instanceof ErrorApi && error.status === 401)) {
    return
  }

  if (error instanceof ErrorApi && error.status === 403 && error.code === 'ACCESO_DENEGADO') {
    accesoDenegado.value = true
    paginado.value = null
    detalle.value = null
    errorGeneral.value = ''
    return
  }
  if (error instanceof ErrorApi && error.code === 'CORREO_YA_REGISTRADO') {
    erroresFormulario.correo = 'Este correo ya está registrado.'
    return
  }
  if (error instanceof ErrorApi && error.details?.length) {
    const camposFormulario = new Map<string, string>([
      ['nombres', 'nombres'],
      ['apellidos', 'apellidos'],
      ['correo', 'correo'],
      ['email', 'correo'],
      ['contrasena', 'contrasenaInicial'],
      ['contrasenainicial', 'contrasenaInicial'],
      ['password', 'contrasenaInicial'],
    ])
    const mensajesSinCampo: string[] = []

    for (const detalleError of error.details) {
      const campo = detalleError.campo
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^a-z]/g, '')
      const campoFormulario = camposFormulario.get(campo)
      if (campoFormulario) erroresFormulario[campoFormulario] = detalleError.mensaje
      else if (detalleError.mensaje.trim()) mensajesSinCampo.push(detalleError.mensaje.trim())
    }

    if (mensajesSinCampo.length) {
      errorGeneral.value = [...new Set(mensajesSinCampo)].join(' ')
      return
    }
    if (Object.keys(erroresFormulario).length) return
  }
  if (error instanceof ErrorApi && error.status === 400) {
    errorGeneral.value = 'El servidor rechazó los datos. Revisa los campos e inténtalo de nuevo.'
  } else if (error instanceof ErrorApi && error.status === 0) {
    errorGeneral.value = 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
  } else {
    errorGeneral.value = error instanceof Error ? error.message : 'Ocurrió un error al comunicarse con el servidor.'
  }
}

async function cargar(paginaSolicitada: number) {
  cargando.value = true
  pagina.value = paginaSolicitada
  errorGeneral.value = ''
  accesoDenegado.value = false
  try {
    const respuesta = await listarAdministradores(paginaSolicitada, 20)
    const ultimaPaginaValida = Math.max(0, respuesta.totalPaginas - 1)

    if (paginaSolicitada > ultimaPaginaValida) {
      pagina.value = ultimaPaginaValida
      paginado.value = await listarAdministradores(ultimaPaginaValida, 20)
    } else {
      paginado.value = respuesta
    }
  } catch (error) {
    paginado.value = null
    manejarError(error)
  } finally {
    cargando.value = false
  }
}

async function verDetalle(id: number) {
  cargandoDetalle.value = true
  detalle.value = null
  errorGeneral.value = ''
  try {
    detalle.value = await obtenerAdministrador(id)
  } catch (error) {
    manejarError(error)
  } finally {
    cargandoDetalle.value = false
  }
}

async function crear(datos: SolicitudCrearAdministrador) {
  if (creando.value) return
  creando.value = true
  mensajeExito.value = ''
  errorGeneral.value = ''
  limpiarErroresFormulario()
  try {
    await crearAdministrador(datos)
    mensajeExito.value = 'La cuenta de administrador se creó correctamente.'
    await cargar(pagina.value)
  } catch (error) {
    manejarError(error)
  } finally {
    creando.value = false
  }
}

async function desactivar(id: number) {
  if (desactivandoId.value !== null || id === idUsuarioActual) return
  desactivandoId.value = id
  mensajeExito.value = ''
  errorGeneral.value = ''
  try {
    await desactivarAdministrador(id)
    detalle.value = detalle.value?.idUsuario === id ? null : detalle.value
    mensajeExito.value = 'La cuenta de administrador se desactivó correctamente.'
    await cargar(pagina.value)
  } catch (error) {
    manejarError(error)
  } finally {
    desactivandoId.value = null
  }
}

onMounted(() => {
  if (usuarioActual.value) void cargar(0)
})
</script>

<template>
  <AdministracionCuentasView
    v-if="usuarioActual"
    :cargando="cargando"
    :paginado="paginado"
    :pagina="pagina"
    :error-general="errorGeneral"
    :acceso-denegado="accesoDenegado"
    :detalle="detalle"
    :cargando-detalle="cargandoDetalle"
    :creando="creando"
    :errores-formulario="erroresFormulario"
    :mensaje-exito="mensajeExito"
    :desactivando-id="desactivandoId"
    :id-usuario-actual="idUsuarioActual"
    @recargar="cargar"
    @ver-detalle="verDetalle"
    @crear="crear"
    @editar-campo="limpiarErrorCampo"
    @desactivar="desactivar"
  />
</template>

