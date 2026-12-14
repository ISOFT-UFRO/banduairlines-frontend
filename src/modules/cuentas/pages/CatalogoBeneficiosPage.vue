<script setup lang="ts">
import {
  computed,
  onMounted,
  onUnmounted,
  ref
} from 'vue'

import CatalogoBeneficiosView from '../views/CatalogoBeneficiosView.vue'
import ConfirmacionCanje from '../components/ConfirmacionCanje.vue'
import ResultadoCanje from '../components/ResultadoCanje.vue'

import {
  limpiarSesionLocal,
  obtenerSesion,
  solicitarConSesion
} from '../services/inicioSesionService'

import { ErrorApi } from '../services/httpClient'

import {
  obtenerCatalogoBeneficios,
  ErrorContratoCatalogo
} from '../services/beneficiosService'

import {
  crearServicioFidelizacion,
  mensajeFidelizacion
} from '../services/fidelizacionResumenService'

import {
  generarClaveCanje,
  realizarCanje
} from '../services/canjesService'

import { navegarCuentas } from '../services/navegacionCuentas'

import type {
  Beneficio,
  EstadoCatalogo
} from '../types/beneficio'

import type {
  CodigoRechazoCanje,
  RespuestaCanje
} from '../types/canje'

type Vista =
  | 'catalogo'
  | 'consultando-saldo'
  | 'error-saldo'
  | 'confirmacion'
  | 'procesando'
  | 'resultado'

type EstadoResultado = 'exito' | 'rechazado' | 'error'

interface IntentoPendiente {
  idUsuario: number
  idBeneficio: number
  nombreBeneficio: string
  clave: string
}

const CLAVE_ALMACENAMIENTO =
  'banduairlines-cuentas-rf8-intento'

const beneficios = ref<Beneficio[]>([])
const estado = ref<EstadoCatalogo>('cargando')
const mensajeError = ref('')

const vista = ref<Vista>('catalogo')
const beneficioSeleccionado = ref<Beneficio | null>(null)
const saldoPuntos = ref<number | null>(null)
const errorSaldo = ref('')
const procesando = ref(false)

const estadoResultado = ref<EstadoResultado>('error')
const respuestaCanje = ref<RespuestaCanje | null>(null)
const codigoRechazo = ref<CodigoRechazoCanje | null>(null)
const mensajeResultado = ref<string | null>(null)
const intentoActivo = ref<IntentoPendiente | null>(null)

let controlador: AbortController | null = null
let numeroSolicitud = 0
let numeroSaldo = 0
let desmontado = false

const codigosRechazo: CodigoRechazoCanje[] = [
  'BENEFICIO_AGOTADO',
  'BENEFICIO_NO_ENCONTRADO',
  'NIVEL_INSUFICIENTE',
  'PUNTOS_INSUFICIENTES',
  'CANJE_DUPLICADO',
  'CUENTA_NO_ENCONTRADA',
  'MILLAS_NO_DISPONIBLES',
  'MOVIMIENTOS_NO_DISPONIBLES'
]

const puedeReintentar = computed(() => {
  const sesion = obtenerSesion()
  const intento = intentoActivo.value

  return (
    !procesando.value &&
    intento !== null &&
    sesion !== null &&
    sesion.usuario.idUsuario === intento.idUsuario
  )
})

function esCodigoRechazo(
  codigo: string | undefined
): codigo is CodigoRechazoCanje {
  return codigosRechazo.some(valor => valor === codigo)
}

function recuperarIntento(): IntentoPendiente | null {
  try {
    const guardado = sessionStorage.getItem(
      CLAVE_ALMACENAMIENTO
    )

    if (!guardado) return null

    const dato: unknown = JSON.parse(guardado)

    if (
      typeof dato !== 'object' ||
      dato === null ||
      Array.isArray(dato)
    ) {
      return null
    }

    const valor = dato as Record<string, unknown>

    if (
      typeof valor.idUsuario !== 'number' ||
      !Number.isSafeInteger(valor.idUsuario) ||
      valor.idUsuario <= 0 ||
      typeof valor.idBeneficio !== 'number' ||
      !Number.isSafeInteger(valor.idBeneficio) ||
      valor.idBeneficio <= 0 ||
      typeof valor.nombreBeneficio !== 'string' ||
      typeof valor.clave !== 'string' ||
      !/^[A-Za-z0-9-]{8,40}$/.test(valor.clave)
    ) {
      return null
    }

    return {
      idUsuario: valor.idUsuario,
      idBeneficio: valor.idBeneficio,
      nombreBeneficio: valor.nombreBeneficio,
      clave: valor.clave
    }
  } catch {
    return null
  }
}

function guardarIntento(
  intento: IntentoPendiente
): boolean {
  try {
    sessionStorage.setItem(
      CLAVE_ALMACENAMIENTO,
      JSON.stringify(intento)
    )

    intentoActivo.value = intento
    return true
  } catch {
    return false
  }
}

function limpiarIntento() {
  intentoActivo.value = null

  try {
    sessionStorage.removeItem(CLAVE_ALMACENAMIENTO)
  } catch {
    return
  }
}

function mostrarResultadoPendiente() {
  const intento = intentoActivo.value
  const sesion = obtenerSesion()

  respuestaCanje.value = null
  codigoRechazo.value = null
  estadoResultado.value = 'error'

  if (
    intento &&
    sesion &&
    intento.idUsuario !== sesion.usuario.idUsuario
  ) {
    mensajeResultado.value =
      'Existe una solicitud pendiente asociada a otra cuenta. Inicia sesión con esa cuenta para verificar el resultado.'
  } else {
    mensajeResultado.value =
      'Hay un intento de canje cuyo resultado no está confirmado. Puedes reintentar la misma solicitud con su clave original.'
  }

  vista.value = 'resultado'
}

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
    } else if (error instanceof ErrorContratoCatalogo) {
      estado.value = 'error'
      mensajeError.value = error.message
    } else if (!obtenerSesion()) {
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
  if (
    vista.value !== 'catalogo' ||
    estado.value !== 'listo' ||
    !beneficio.disponible
  ) return

  if (intentoActivo.value) {
    mostrarResultadoPendiente()
    return
  }

  const sesion = obtenerSesion()

  if (!sesion) {
    estado.value = 'sin-sesion'
    return
  }

  if (sesion.usuario.rol !== 'PASAJERO') {
    estado.value = 'sin-permiso'
    return
  }

  beneficioSeleccionado.value = beneficio
  await consultarSaldo()
}

async function consultarSaldo() {
  const beneficio = beneficioSeleccionado.value

  if (!beneficio) return

  numeroSaldo++
  const consultaActual = numeroSaldo

  saldoPuntos.value = null
  errorSaldo.value = ''
  vista.value = 'consultando-saldo'

  try {
    const servicio = crearServicioFidelizacion(
      solicitarConSesion
    )

    const resumen = await servicio.resumen()

    if (
      desmontado ||
      consultaActual !== numeroSaldo
    ) return

    saldoPuntos.value = resumen.puntosDisponibles
    vista.value = 'confirmacion'
  } catch (error: unknown) {
    if (
      desmontado ||
      consultaActual !== numeroSaldo
    ) return

    if (
      error instanceof ErrorApi &&
      error.status === 401
    ) {
      limpiarSesionLocal()
      estado.value = 'sin-sesion'
      vista.value = 'catalogo'
      return
    }

    if (!obtenerSesion()) {
      estado.value = 'sin-sesion'
      vista.value = 'catalogo'
      return
    }

    errorSaldo.value = mensajeFidelizacion(
      error,
      'No se pudo consultar tu saldo de puntos.'
    )

    vista.value = 'error-saldo'
  }
}

async function ejecutarCanje() {
  if (procesando.value) return

  const sesion = obtenerSesion()

  if (!sesion || sesion.usuario.rol !== 'PASAJERO') {
    estado.value = 'sin-sesion'
    vista.value = 'catalogo'
    return
  }

  let intento = intentoActivo.value

  if (
    intento &&
    intento.idUsuario !== sesion.usuario.idUsuario
  ) {
    mostrarResultadoPendiente()
    return
  }

  if (!intento) {
    const beneficio = beneficioSeleccionado.value

    if (
      !beneficio ||
      !beneficio.disponible ||
      saldoPuntos.value === null ||
      saldoPuntos.value < beneficio.costoPuntos
    ) return

    intento = {
      idUsuario: sesion.usuario.idUsuario,
      idBeneficio: beneficio.idBeneficio,
      nombreBeneficio: beneficio.nombre,
      clave: generarClaveCanje()
    }

    if (!guardarIntento(intento)) {
      errorSaldo.value =
        'No se pudo guardar la clave de seguridad del canje. No se enviará la solicitud.'
      vista.value = 'error-saldo'
      return
    }
  }

  procesando.value = true
  vista.value = 'procesando'

  mensajeResultado.value = null
  codigoRechazo.value = null
  respuestaCanje.value = null

  try {
    const resultado = await realizarCanje(
      { idBeneficio: intento.idBeneficio },
      intento.clave
    )

    limpiarIntento()

    if (desmontado) return

    respuestaCanje.value = resultado
    estadoResultado.value = 'exito'
  } catch (error: unknown) {
    if (error instanceof ErrorApi) {
      const rechazoDefinitivo = [
        400, 401, 403, 404, 409, 422
      ].includes(error.status)

      if (rechazoDefinitivo) {
        limpiarIntento()
      }

      if (desmontado) return

      estadoResultado.value =
        rechazoDefinitivo ? 'rechazado' : 'error'

      mensajeResultado.value = error.message

      if (
        rechazoDefinitivo &&
        esCodigoRechazo(error.code)
      ) {
        codigoRechazo.value = error.code
      }

      if (error.status === 401) {
        limpiarSesionLocal()
      }
    } else {
      if (desmontado) return

      estadoResultado.value = 'error'
      mensajeResultado.value =
        'No fue posible confirmar el resultado del canje.'
    }
  } finally {
    procesando.value = false

    if (!desmontado) {
      vista.value = 'resultado'
    }
  }
}

function reintentarCanje() {
  if (!puedeReintentar.value) return
  void ejecutarCanje()
}

function volverCatalogo() {
  if (procesando.value) return

  numeroSaldo++
  beneficioSeleccionado.value = null
  saldoPuntos.value = null
  vista.value = 'catalogo'

  void cargarCatalogo()
}

onMounted(() => {
  const guardado = recuperarIntento()
  const sesion = obtenerSesion()

  if (guardado) {
    intentoActivo.value = guardado

    if (sesion) {
      mostrarResultadoPendiente()
      return
    }
  }

  void cargarCatalogo()
})

onUnmounted(() => {
  desmontado = true
  numeroSolicitud++
  numeroSaldo++
  controlador?.abort()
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
        @click="consultarSaldo"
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
    @confirmar="ejecutarCanje"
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
    :nombre-beneficio="
      intentoActivo?.nombreBeneficio ||
      beneficioSeleccionado?.nombre ||
      null
    "
    :puede-reintentar="puedeReintentar"
    @volver="volverCatalogo"
    @reintentar="reintentarCanje"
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
  background: #d9d9d9;
  color: #082a50;
  font-family: Arial, Helvetica, sans-serif;
}

.tarjeta-intermedia {
  width: 100%;
  max-width: 355px;
  padding: 30px;
  border-radius: 11px;
  background: #ffffff;
  box-sizing: border-box;
}

.tarjeta-intermedia h2 {
  margin: 0 0 12px;
  font-size: 22px;
}

.tarjeta-intermedia p {
  font-size: 13px;
  line-height: 1.5;
}

.tarjeta-intermedia button {
  display: block;
  width: 100%;
  min-height: 40px;
  margin-top: 12px;
  padding: 10px;
  border: 1px solid #0062e6;
  border-radius: 6px;
  background: #ffffff;
  color: #0062c9;
  font-family: inherit;
  font-size: 13px;
  cursor: pointer;
}

.tarjeta-intermedia button:first-of-type {
  background: #0062e6;
  color: #ffffff;
}

.tarjeta-intermedia button:focus-visible {
  outline: 2px solid #082a50;
  outline-offset: 3px;
}
</style>