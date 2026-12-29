<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'

import CatalogoBeneficiosView from './CatalogoBeneficiosView.vue'
import ConfirmacionCanje from '../../components/cuentas/ConfirmacionCanje.vue'
import ResultadoCanje from '../../components/cuentas/ResultadoCanje.vue'

import {
  limpiarSesionLocal,
  obtenerSesion
} from '../../services/cuentas/inicioSesionService'

import { ErrorApi } from '../../services/cuentas/httpClient'

import {
  obtenerCatalogoBeneficios,
  ErrorContratoCatalogo
} from '../../services/cuentas/beneficiosService'

import { usarNavegacionCuentas } from '../../services/cuentas/navegacionCuentas'

import {
  useCanjeBeneficio
} from '../../composables/cuentas/useCanjeBeneficio'

import type {
  Beneficio,
  EstadoCatalogo
} from '../../types/cuentas/beneficio'

const navegarCuentas = usarNavegacionCuentas()

const beneficios = ref<Beneficio[]>([])
const estado = ref<EstadoCatalogo>('cargando')
const mensajeError = ref('')

const canje = useCanjeBeneficio()

const {
  vista,
  beneficioSeleccionado,
  saldoPuntos,
  errorSaldo,
  procesando,
  estadoResultado,
  respuestaCanje,
  codigoRechazo,
  mensajeResultado,
  puedeReintentar,
  nombreBeneficio,
  actualizacionFidelizacion,
  actualizandoFidelizacion
} = canje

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
      if (
        error.status === 401 ||
        error.code === 'NO_AUTENTICADO'
      ) {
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
    } else if (
      error instanceof ErrorContratoCatalogo
    ) {
      estado.value = 'error'
      mensajeError.value = error.message
    } else if (!obtenerSesion()) {
      limpiarSesionLocal()
      estado.value = 'sin-sesion'
    } else {
      estado.value = 'error'
      mensajeError.value =
        'Ocurrió un error al consultar el catálogo.'
    }
  } finally {
    if (controlador === nuevoControlador) {
      controlador = null
    }
  }
}

async function seleccionarBeneficio(
  beneficio: Beneficio
) {
  await canje.seleccionarBeneficio(beneficio)

  if (
    vista.value === 'catalogo' &&
    !obtenerSesion()
  ) {
    void cargarCatalogo()
  }
}

async function reintentarSaldo() {
  await canje.consultarSaldo()

  if (vista.value === 'catalogo') {
    void cargarCatalogo()
  }
}

async function volverCatalogo() {
  canje.volverCatalogo()
  await cargarCatalogo()
  await nextTick()
  document.getElementById('catalogo-beneficios-titulo')?.focus()
}

onMounted(() => {
  canje.inicializar()

  if (vista.value === 'catalogo') {
    void cargarCatalogo()
  }
})

onUnmounted(() => {
  desmontado = true
  numeroSolicitud++
  controlador?.abort()
  canje.desmontar()
})
</script>

<template>
  <CatalogoBeneficiosView
    v-if="vista === 'catalogo'"
    :beneficios="beneficios"
    :estado="estado"
    :mensaje-error="mensajeError"
    @reintentar="cargarCatalogo"
    @iniciar-sesion="
      navegarCuentas('/cuentas/inicio-sesion')
    "
    @seleccionar="seleccionarBeneficio"
  />

  <main
    v-else-if="vista === 'consultando-saldo'"
    class="estado-intermedio"
    role="status"
  >
    <section class="tarjeta-intermedia">
      <h2>Consultando tus puntos</h2>
      <p>
        Estamos verificando tu saldo disponible.
      </p>
    </section>
  </main>

  <main
    v-else-if="vista === 'error-saldo'"
    class="estado-intermedio"
  >
    <section
      class="tarjeta-intermedia"
      role="alert"
    >
      <h2>No se pudo continuar</h2>

      <p>{{ errorSaldo }}</p>

      <button
        type="button"
        @click="reintentarSaldo"
      >
        Reintentar consulta
      </button>

      <button
        type="button"
        @click="volverCatalogo"
      >
        Volver al catálogo
      </button>
    </section>
  </main>

  <ConfirmacionCanje
    v-else-if="
      vista === 'confirmacion' &&
      beneficioSeleccionado
    "
    :beneficio="beneficioSeleccionado"
    :saldo-puntos="saldoPuntos"
    :procesando="procesando"
    @confirmar="canje.ejecutarCanje"
    @cancelar="volverCatalogo"
  />

  <main
    v-else-if="vista === 'procesando'"
    class="estado-intermedio"
    role="status"
    aria-live="polite"
  >
    <section class="tarjeta-intermedia">
      <h2>Procesando tu canje</h2>

      <p>
        Estamos esperando la confirmación del servidor.
      </p>

      <p>
        No envíes otra solicitud mientras
        se procesa el canje.
      </p>
    </section>
  </main>

  <ResultadoCanje
    v-else-if="vista === 'resultado'"
    :estado="estadoResultado"
    :resultado="respuestaCanje"
    :codigo-rechazo="codigoRechazo"
    :mensaje="mensajeResultado"
    :nombre-beneficio="nombreBeneficio"
    :puede-reintentar="puedeReintentar"
    :actualizacion="actualizacionFidelizacion"
    :actualizando="actualizandoFidelizacion"
    @volver="volverCatalogo"
    @reintentar="canje.ejecutarCanje"
    @ver-historial="
      navegarCuentas('/cuentas/fidelizacion')
    "
  />
</template>

<style scoped>
.estado-intermedio {
  min-height: calc(100vh - 56px);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 50px 20px;
  box-sizing: border-box;
  background: var(--color-bg-muted);
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
}

.tarjeta-intermedia {
  width: 100%;
  max-width: 355px;
  padding: 30px;
  border-radius: 11px;
  background: var(--color-bg-surface);
  box-sizing: border-box;
}

.tarjeta-intermedia h2 {
  margin: 0 0 12px;
  font-size: var(--font-size-lg);
}

.tarjeta-intermedia p {
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.tarjeta-intermedia button {
  display: block;
  width: 100%;
  min-height: 40px;
  margin-top: 12px;
  padding: 10px;
  border: 1px solid var(--color-primary);
  border-radius: 6px;
  background: var(--color-bg-surface);
  color: var(--color-primary);
  font: inherit;
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.tarjeta-intermedia button:first-of-type {
  background: var(--color-primary);
  color: var(--color-text-inverse);
}

.tarjeta-intermedia button:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 3px;
}
</style>
