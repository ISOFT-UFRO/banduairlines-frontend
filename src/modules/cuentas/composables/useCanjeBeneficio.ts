import { computed, ref } from 'vue'
import { ErrorApi } from '../services/httpClient'
import {
  limpiarSesionLocal,
  obtenerSesion,
  solicitarConSesion
} from '../services/inicioSesionService'
import {
  crearServicioFidelizacion,
  mensajeFidelizacion
} from '../services/fidelizacionResumenService'
import {
  generarClaveCanje,
  realizarCanje,
  ErrorContratoCanje
} from '../services/canjesService'

import type { Beneficio } from '../types/beneficio'
import type {
  CodigoRechazoCanje,
  RespuestaCanje
} from '../types/canje'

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

  let serieSaldo = 0
  let desmontado = false

  const puedeReintentar = computed(() => {
    const sesion = obtenerSesion()
    const intento = intentoActivo.value

    return (
      !procesando.value &&
      estadoResultado.value === 'error' &&
      intento !== null &&
      sesion !== null &&
      sesion.usuario.rol === 'PASAJERO' &&
      sesion.usuario.idUsuario === intento.idUsuario
    )
  })

  const nombreBeneficio = computed(() =>
    intentoActivo.value?.nombreBeneficio ??
    beneficioSeleccionado.value?.nombre ??
    null
  )

  function claveUsuario(idUsuario: number): string {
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
        saldoPuntos.value <
          beneficio.costoPuntos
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
    } catch (error: unknown) {
      const definitivo =
        error instanceof ErrorApi &&
        [400, 401, 403, 404, 409, 422].includes(
          error.status
        )

      if (definitivo) {
        limpiarIntento()
      }

      if (desmontado) return

      const sesionActual = obtenerSesion()

      if (
        sesionActual &&
        sesionActual.usuario.idUsuario !== idUsuario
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