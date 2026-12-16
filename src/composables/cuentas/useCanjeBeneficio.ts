import { computed, ref } from 'vue'
import { ErrorApi } from '../../services/cuentas/httpClient'
import {
  limpiarSesionLocal,
  obtenerSesion,
  solicitarConSesion
} from '../../services/cuentas/inicioSesionService'
import {
  crearServicioFidelizacion,
  mensajeFidelizacion
} from '../../services/cuentas/fidelizacionResumenService'
import {
  generarClaveCanje,
  realizarCanje,
  ErrorContratoCanje
} from '../../services/cuentas/canjesService'
import {
  actualizarFidelizacionTrasCanje
} from '../../services/cuentas/actualizacionFidelizacionService'

import type {
  ActualizacionFidelizacion
} from '../../services/cuentas/actualizacionFidelizacionService'
import type { Beneficio } from '../../types/cuentas/beneficio'
import type {
  CodigoRechazoCanje,
  RespuestaCanje
} from '../../types/cuentas/canje'

type VistaCanje =
  | 'catalogo'
  | 'consultando-saldo'
  | 'error-saldo'
  | 'confirmacion'
  | 'procesando'
  | 'resultado'

type EstadoResultado =
  | 'exito'
  | 'rechazado'
  | 'error'

interface IntentoPendiente {
  idUsuario: number
  idBeneficio: number
  nombreBeneficio: string
  clave: string
}

const PREFIJO_ALMACENAMIENTO =
  'banduairlines-cuentas-rf8-intento-'

const CLAVE_ANTERIOR =
  'banduairlines-cuentas-rf8-intento'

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

function esIntento(
  valor: unknown
): valor is IntentoPendiente {
  if (
    typeof valor !== 'object' ||
    valor === null ||
    Array.isArray(valor)
  ) {
    return false
  }

  const dato = valor as Record<string, unknown>

  return (
    typeof dato.idUsuario === 'number' &&
    Number.isSafeInteger(dato.idUsuario) &&
    dato.idUsuario > 0 &&
    typeof dato.idBeneficio === 'number' &&
    Number.isSafeInteger(dato.idBeneficio) &&
    dato.idBeneficio > 0 &&
    typeof dato.nombreBeneficio === 'string' &&
    typeof dato.clave === 'string' &&
    /^[A-Za-z0-9-]{8,40}$/.test(dato.clave)
  )
}

function leerIntento(
  clave: string
): IntentoPendiente | null {
  try {
    if (typeof sessionStorage === 'undefined') return null
    const contenido = sessionStorage.getItem(clave)

    if (!contenido) return null

    const dato: unknown = JSON.parse(contenido)

    return esIntento(dato) ? dato : null
  } catch {
    return null
  }
}

export function useCanjeBeneficio() {
  const vista = ref<VistaCanje>('catalogo')

  const beneficioSeleccionado =
    ref<Beneficio | null>(null)

  const saldoPuntos = ref<number | null>(null)
  const errorSaldo = ref('')
  const procesando = ref(false)

  const estadoResultado =
    ref<EstadoResultado>('error')

  const respuestaCanje =
    ref<RespuestaCanje | null>(null)

  const codigoRechazo =
    ref<CodigoRechazoCanje | null>(null)

  const mensajeResultado =
    ref<string | null>(null)

  const intentoActivo =
    ref<IntentoPendiente | null>(null)

  const actualizacionFidelizacion =
    ref<ActualizacionFidelizacion | null>(null)

  const actualizandoFidelizacion = ref(false)

  let serieSaldo = 0
  let serieActualizacion = 0
  let desmontado = false

  const puedeReintentar = computed(() => {
    const sesion = obtenerSesion()

    return (
      !procesando.value &&
      estadoResultado.value === 'error' &&
      intentoActivo.value !== null &&
      sesion?.usuario.rol === 'PASAJERO' &&
      sesion.usuario.idUsuario ===
        intentoActivo.value.idUsuario
    )
  })

  const nombreBeneficio = computed(() =>
    intentoActivo.value?.nombreBeneficio ??
    beneficioSeleccionado.value?.nombre ??
    null
  )

  function claveUsuario(idUsuario: number) {
    return PREFIJO_ALMACENAMIENTO + idUsuario
  }

  function recuperarIntento(
    idUsuario: number
  ): IntentoPendiente | null {
    const guardado = leerIntento(
      claveUsuario(idUsuario)
    )

    if (guardado?.idUsuario === idUsuario) {
      return guardado
    }

    const anterior = leerIntento(CLAVE_ANTERIOR)

    if (anterior?.idUsuario !== idUsuario) {
      return null
    }

    try {
      if (typeof sessionStorage === 'undefined') return anterior
      sessionStorage.setItem(
        claveUsuario(idUsuario),
        JSON.stringify(anterior)
      )

      sessionStorage.removeItem(CLAVE_ANTERIOR)
    } catch {
      return anterior
    }

    return anterior
  }

  function guardarIntento(
    intento: IntentoPendiente
  ): boolean {
    try {
      if (typeof sessionStorage === 'undefined') return false
      sessionStorage.setItem(
        claveUsuario(intento.idUsuario),
        JSON.stringify(intento)
      )

      intentoActivo.value = intento
      return true
    } catch {
      return false
    }
  }

  function limpiarIntento() {
    const idUsuario = intentoActivo.value?.idUsuario

    if (idUsuario === undefined) return

    intentoActivo.value = null

    try {
      if (typeof sessionStorage === 'undefined') return
      sessionStorage.removeItem(
        claveUsuario(idUsuario)
      )

      const anterior = leerIntento(CLAVE_ANTERIOR)

      if (anterior?.idUsuario === idUsuario) {
        sessionStorage.removeItem(CLAVE_ANTERIOR)
      }
    } catch {
      return
    }
  }

  function mostrarPendiente() {
    respuestaCanje.value = null
    codigoRechazo.value = null
    estadoResultado.value = 'error'

    mensajeResultado.value =
      'Hay un canje cuyo resultado no está confirmado. ' +
      'Puedes reintentar la misma solicitud sin generar una clave nueva.'

    vista.value = 'resultado'
  }

  function inicializar() {
    const sesion = obtenerSesion()

    if (
      !sesion ||
      sesion.usuario.rol !== 'PASAJERO'
    ) return

    const pendiente = recuperarIntento(
      sesion.usuario.idUsuario
    )

    if (pendiente) {
      intentoActivo.value = pendiente
      mostrarPendiente()
    }
  }

  async function seleccionarBeneficio(
    beneficio: Beneficio
  ) {
    if (
      vista.value !== 'catalogo' ||
      !beneficio.disponible
    ) return

    const sesion = obtenerSesion()

    if (
      !sesion ||
      sesion.usuario.rol !== 'PASAJERO'
    ) return

    const pendiente =
      intentoActivo.value ??
      recuperarIntento(sesion.usuario.idUsuario)

    if (pendiente) {
      intentoActivo.value = pendiente
      mostrarPendiente()
      return
    }

    beneficioSeleccionado.value = beneficio

    await consultarSaldo()
  }

  async function consultarSaldo() {
    if (
      !beneficioSeleccionado.value ||
      intentoActivo.value
    ) return

    const sesion = obtenerSesion()

    if (
      !sesion ||
      sesion.usuario.rol !== 'PASAJERO'
    ) {
      vista.value = 'catalogo'
      return
    }

    const idUsuario = sesion.usuario.idUsuario
    const consulta = ++serieSaldo

    errorSaldo.value = ''
    saldoPuntos.value = null
    vista.value = 'consultando-saldo'

    try {
      const servicio = crearServicioFidelizacion(
        solicitarConSesion
      )

      const resumen = await servicio.resumen()

      if (
        desmontado ||
        consulta !== serieSaldo
      ) return

      if (
        obtenerSesion()?.usuario.idUsuario !==
        idUsuario
      ) {
        vista.value = 'catalogo'
        return
      }

      if (
        !Number.isSafeInteger(
          resumen.puntosDisponibles
        ) ||
        resumen.puntosDisponibles < 0
      ) {
        throw new Error(
          'Saldo de puntos inválido.'
        )
      }

      saldoPuntos.value =
        resumen.puntosDisponibles

      vista.value = 'confirmacion'
    } catch (error: unknown) {
      if (
        desmontado ||
        consulta !== serieSaldo
      ) return

      if (
        error instanceof ErrorApi &&
        (
          error.status === 401 ||
          error.code === 'NO_AUTENTICADO'
        )
      ) {
        limpiarSesionLocal()
        vista.value = 'catalogo'
        return
      }

      if (!obtenerSesion()) {
        vista.value = 'catalogo'
        return
      }

      errorSaldo.value = mensajeFidelizacion(
        error,
        'No fue posible consultar tu saldo de puntos.'
      )

      vista.value = 'error-saldo'
    }
  }

  async function refrescarFidelizacion(
    idUsuario: number
  ) {
    const consulta = ++serieActualizacion

    actualizandoFidelizacion.value = true
    actualizacionFidelizacion.value = null

    try {
      const datos =
        await actualizarFidelizacionTrasCanje()

      if (
        desmontado ||
        consulta !== serieActualizacion
      ) return

      if (
        obtenerSesion()?.usuario.idUsuario !==
        idUsuario
      ) return

      actualizacionFidelizacion.value = datos
    } catch {
      if (
        desmontado ||
        consulta !== serieActualizacion
      ) return

      if (
        obtenerSesion()?.usuario.idUsuario !==
        idUsuario
      ) return

      actualizacionFidelizacion.value = {
        resumen: null,
        historial: null,
        errorResumen:
          'No fue posible actualizar tu saldo de puntos.',
        errorHistorial:
          'No fue posible actualizar tu historial de movimientos.'
      }
    } finally {
      if (
        !desmontado &&
        consulta === serieActualizacion
      ) {
        actualizandoFidelizacion.value = false
      }
    }
  }

  async function ejecutarCanje() {
    if (procesando.value) return

    const sesion = obtenerSesion()

    if (
      !sesion ||
      sesion.usuario.rol !== 'PASAJERO'
    ) {
      vista.value = 'catalogo'
      return
    }

    const idUsuario = sesion.usuario.idUsuario

    let intento =
      intentoActivo.value ??
      recuperarIntento(idUsuario)

    if (
      intento &&
      intento.idUsuario !== idUsuario
    ) return

    if (intento) {
      if (
        vista.value !== 'resultado' ||
        estadoResultado.value !== 'error'
      ) {
        intentoActivo.value = intento
        mostrarPendiente()
        return
      }

      intentoActivo.value = intento
    } else {
      if (vista.value !== 'confirmacion') return

      const beneficio = beneficioSeleccionado.value

      if (
        !beneficio ||
        !beneficio.disponible ||
        saldoPuntos.value === null ||
        saldoPuntos.value < beneficio.costoPuntos
      ) return

      intento = {
        idUsuario,
        idBeneficio: beneficio.idBeneficio,
        nombreBeneficio: beneficio.nombre,
        clave: generarClaveCanje()
      }

      if (!guardarIntento(intento)) {
        errorSaldo.value =
          'No se pudo conservar la clave de seguridad del canje. ' +
          'No se envió ninguna solicitud.'

        vista.value = 'error-saldo'
        return
      }
    }

    procesando.value = true
    vista.value = 'procesando'

    respuestaCanje.value = null
    codigoRechazo.value = null
    mensajeResultado.value = null

    serieActualizacion++
    actualizacionFidelizacion.value = null
    actualizandoFidelizacion.value = false

    try {
      const respuesta = await realizarCanje(
        { idBeneficio: intento.idBeneficio },
        intento.clave
      )

      limpiarIntento()

      if (
        desmontado ||
        obtenerSesion()?.usuario.idUsuario !==
          idUsuario
      ) return

      respuestaCanje.value = respuesta
      estadoResultado.value = 'exito'

      void refrescarFidelizacion(idUsuario)
    } catch (error: unknown) {
      const definitivo =
        error instanceof ErrorApi &&
        [400, 401, 403, 404, 409, 422].includes(
          error.status
        )

      if (definitivo) {
        limpiarIntento()
      }

      if (
        desmontado ||
        (
          obtenerSesion() &&
          obtenerSesion()?.usuario.idUsuario !==
            idUsuario
        )
      ) return

      estadoResultado.value =
        definitivo ? 'rechazado' : 'error'

      if (error instanceof ErrorApi) {
        mensajeResultado.value = error.message

        if (
          error.code &&
          codigosRechazo.includes(
            error.code as CodigoRechazoCanje
          )
        ) {
          codigoRechazo.value =
            error.code as CodigoRechazoCanje
        }

        if (error.status === 401) {
          limpiarSesionLocal()
        }
      } else if (
        error instanceof ErrorContratoCanje
      ) {
        mensajeResultado.value =
          'El servidor devolvió una respuesta inesperada. ' +
          'Antes de iniciar otra solicitud, reintenta con la misma clave.'
      } else {
        mensajeResultado.value =
          'No se pudo confirmar el resultado del canje. ' +
          'Antes de iniciar otra solicitud, reintenta con la misma clave.'
      }
    } finally {
      procesando.value = false

      if (!desmontado) {
        vista.value = 'resultado'
      }
    }
  }

  function volverCatalogo() {
    if (procesando.value) return

    serieSaldo++
    beneficioSeleccionado.value = null
    saldoPuntos.value = null
    vista.value = 'catalogo'
  }

  function desmontar() {
    desmontado = true
    serieSaldo++
    serieActualizacion++
  }

  return {
    vista,
    beneficioSeleccionado,
    saldoPuntos,
    errorSaldo,
    procesando,
    estadoResultado,
    respuestaCanje,
    codigoRechazo,
    mensajeResultado,
    actualizacionFidelizacion,
    actualizandoFidelizacion,
    puedeReintentar,
    nombreBeneficio,
    inicializar,
    seleccionarBeneficio,
    consultarSaldo,
    ejecutarCanje,
    volverCatalogo,
    desmontar
  }
}
