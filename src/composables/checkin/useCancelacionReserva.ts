import { computed, reactive, ref, watch, type Ref } from 'vue'
import { MESES_VIGENCIA_CUPON, MINUTOS_LIMITE_CANCELACION_ONLINE } from '../../constants/checkin/cancelacion'
import { codigoDeError, mensajeDeError, type CancelacionService } from '../../services/checkin/cancelacionService'
import type {
  IntentoFallido,
  MotivoCancelacion,
  PasoCancelacion,
  ResultadoCancelacion,
} from '../../types/checkin/cancelacion'
import type { Reserva } from '../../types/checkin/reserva'
import {
  codigoCupon,
  motivoNoCancelable,
  pasajerosConCheckin,
  pasajerosConCupon,
  puedeCancelarOnline,
} from '../../utils/checkin/cancelacion'
import { sumarMeses } from '../../utils/checkin/fechas'


export function useCancelacionReserva(pnr: Ref<string>, servicio: CancelacionService, ahora: Ref<Date>) {
  const paso = ref<PasoCancelacion>('cargando')
  const reserva = ref<Reserva | null>(null)
  const resultado = ref<ResultadoCancelacion | null>(null)
  const intentoFallido = ref<IntentoFallido | null>(null)
  const mensajeErrorCarga = ref('')
  // false cuando la reserva no se puede cancelar: volver a cargar no cambia nada.
  const errorReintentable = ref(true)
  const modalAbierto = ref(false)
  const procesando = ref(false)

  const formulario = reactive({
    motivo: null as MotivoCancelacion | null,
    aceptaCondiciones: false,
    aceptaSinCupon: false,
  })

  const conCheckin = computed(() => (reserva.value ? pasajerosConCheckin(reserva.value) : []))
  const conCupon = computed(() => (reserva.value ? pasajerosConCupon(reserva.value) : []))
  const cantidadCupones = computed(() => conCupon.value.length)
  const hayPasajerosConCheckin = computed(() => conCheckin.value.length > 0)

  const correoEnvio = computed(() => reserva.value?.correoContacto ?? '')

  const codigoEjemplo = computed(() => (reserva.value ? codigoCupon(reserva.value.pnr, 0) : ''))
  const vencimientoEjemplo = computed(() => sumarMeses(ahora.value, MESES_VIGENCIA_CUPON))

  function dentroDelPlazo(): boolean {
    return !!reserva.value && puedeCancelarOnline(reserva.value, ahora.value, MINUTOS_LIMITE_CANCELACION_ONLINE)
  }

  function mostrarError(mensaje: string, reintentable: boolean) {
    mensajeErrorCarga.value = mensaje
    errorReintentable.value = reintentable
    paso.value = 'error-carga'
  }

  function irAFueraDePlazo() {
    modalAbierto.value = false
    paso.value = 'fuera-de-plazo'
  }

  async function cargar() {
    paso.value = 'cargando'
    mensajeErrorCarga.value = ''
    try {
      const datos = await servicio.obtenerReserva(pnr.value)
      reserva.value = datos
      const motivo = motivoNoCancelable(datos)
      if (motivo) {
        mostrarError(motivo, false)
      } else {
        paso.value = dentroDelPlazo() ? 'revision' : 'fuera-de-plazo'
      }
    } catch (error) {
      mostrarError(mensajeDeError(error), codigoDeError(error) !== 'RESERVA_NO_CANCELABLE')
    }
  }

  function abrirConfirmacion() {
    if (!dentroDelPlazo()) return irAFueraDePlazo()
    if (hayPasajerosConCheckin.value ? !formulario.aceptaSinCupon : !formulario.aceptaCondiciones) return
    modalAbierto.value = true
  }

  function cerrarConfirmacion() {
    if (!procesando.value) modalAbierto.value = false
  }

  async function confirmarCancelacion() {
    if (!reserva.value || procesando.value) return
    if (!dentroDelPlazo()) return irAFueraDePlazo()

    procesando.value = true
    const intentoEn = new Date().toISOString()
    try {
      resultado.value = await servicio.cancelarReserva({
        pnr: reserva.value.pnr,
        motivo: formulario.motivo,
      })
      reserva.value = { ...reserva.value, estado: 'CANCELADA' }
      intentoFallido.value = null
      paso.value = 'exitosa'
    } catch (error) {
      const codigo = codigoDeError(error)
      if (codigo === 'FUERA_DE_PLAZO') {
        irAFueraDePlazo()
      } else if (codigo === 'EMISION_CUPONES') {
        intentoFallido.value = {
          intentoEn,
          cuponesSolicitados: cantidadCupones.value,
          motivo: mensajeDeError(error),
        }
        paso.value = 'error-emision'
      } else {
        mostrarError(mensajeDeError(error), codigo !== 'RESERVA_NO_CANCELABLE')
      }
    } finally {
      procesando.value = false
      modalAbierto.value = false
    }
  }

  watch(ahora, () => {
    if (paso.value === 'revision' && !procesando.value && !dentroDelPlazo()) irAFueraDePlazo()
  })

  return {
    paso,
    reserva,
    resultado,
    intentoFallido,
    mensajeErrorCarga,
    errorReintentable,
    modalAbierto,
    procesando,
    formulario,
    conCheckin,
    conCupon,
    cantidadCupones,
    hayPasajerosConCheckin,
    correoEnvio,
    codigoEjemplo,
    vencimientoEjemplo,
    cargar,
    abrirConfirmacion,
    cerrarConfirmacion,
    confirmarCancelacion,
  }
}
