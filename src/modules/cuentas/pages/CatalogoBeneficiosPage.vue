<script setup lang="ts">
import {
  onMounted,
  onUnmounted,
  ref
} from 'vue'

import CatalogoBeneficiosView from '../views/CatalogoBeneficiosView.vue'

import { limpiarSesionLocal, obtenerSesion } from '../services/inicioSesionService'
import { ErrorApi } from '../services/httpClient'

import {
  obtenerCatalogoBeneficios,
  ErrorContratoCatalogo
} from '../services/beneficiosService'

import type {
  Beneficio,
  EstadoCatalogo
} from '../types/beneficio'
import { navegarCuentas } from '../services/navegacionCuentas'

const beneficios = ref<Beneficio[]>([])
const estado = ref<EstadoCatalogo>('cargando')
const mensajeError = ref('')

let controlador: AbortController | null = null
let numeroSolicitud = 0
let desmontado = false

async function cargarCatalogo() {
  numeroSolicitud++
  const solicitudActual = numeroSolicitud

  controlador?.abort()
  controlador = null

  beneficios.value = []
  mensajeError.value = ''

  const sesion = obtenerSesion()

  if (!sesion) {
    estado.value = 'sin-sesion'
    return
  }

  if (sesion.usuario.rol !== 'PASAJERO') {
    estado.value = 'sin-permiso'
    return
  }

  estado.value = 'cargando'

  const nuevoControlador = new AbortController()
  controlador = nuevoControlador

  try {
    // GET /api/v1/fidelizacion/beneficios
    const resultado = await obtenerCatalogoBeneficios(
      nuevoControlador.signal
    )

    if (
      desmontado ||
      solicitudActual !== numeroSolicitud
    ) return

    beneficios.value = resultado
    estado.value = 'listo'
  } catch (error: unknown) {
    if (
      desmontado ||
      solicitudActual !== numeroSolicitud ||
      nuevoControlador.signal.aborted
    ) return

    if (error instanceof ErrorApi) {
      if (error.status === 401 || error.code === 'NO_AUTENTICADO') {
        limpiarSesionLocal()
        estado.value = 'sin-sesion'
      } else if (error.status === 403) {
        estado.value = 'sin-permiso'
      } else {
        estado.value = 'error'
        mensajeError.value =
          'No fue posible consultar los beneficios. ' +
          error.message
      }
    } else if (error instanceof ErrorContratoCatalogo) {
      estado.value = 'error'
      mensajeError.value = error.message
    } else {
      const sesionActual = obtenerSesion()

      if (!sesionActual) {
        limpiarSesionLocal()
        estado.value = 'sin-sesion'
      } else {
        estado.value = 'error'
        mensajeError.value =
          'Ocurrió un error al consultar el catálogo.'
      }
    }
  } finally {
    if (controlador === nuevoControlador) {
      controlador = null
    }
  }
}

onMounted(() => {
  void cargarCatalogo()
})

onUnmounted(() => {
  desmontado = true
  numeroSolicitud++
  controlador?.abort()
})
</script>

<template>
  <CatalogoBeneficiosView
    :beneficios="beneficios"
    :estado="estado"
    :mensaje-error="mensajeError"
    @reintentar="cargarCatalogo"
    @iniciar-sesion="navegarCuentas('/cuentas/inicio-sesion')"
  />
</template>
