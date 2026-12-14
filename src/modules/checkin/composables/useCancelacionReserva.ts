import { computed, reactive, ref, watch, type Ref } from 'vue'
import { MESES_VIGENCIA_CUPON, MINUTOS_LIMITE_CANCELACION_ONLINE } from '../constants/cancelacion'
import { codigoDeError, mensajeDeError, type CancelacionService } from '../services/cancelacionService'
import type {
  IntentoFallido,
  MotivoCancelacion,
  PasoCancelacion,
  ResultadoCancelacion,
} from '../types/cancelacion'
import type { Reserva } from '../types/reserva'
import {
  codigoCupon,
  esCorreoValido,
  pasajerosConCheckin,
  pasajerosConCupon,
  puedeCancelarOnline,
} from '../utils/cancelacion'
import { sumarMeses } from '../utils/fechas'


export function useCancelacionReserva(pnr: Ref<string>, servicio: CancelacionService, ahora: Ref<Date>) {
  const paso = ref<PasoCancelacion>('cargando')
  const reserva = ref<Reserva | null>(null)
  const resultado = ref<ResultadoCancelacion | null>(null)
  const intentoFallido = ref<IntentoFallido | null>(null)
  const mensajeErrorCarga = ref('')
  const modalAbierto = ref(false)
  const procesando = ref(false)
  const intentoEnviar = ref(false)

  const formulario = reactive({
    correo: '',
    motivo: null as MotivoCancelacion | null,
    aceptaCondiciones: false,
    aceptaSinCupon: false,
  })

  const conCheckin = computed(() => (reserva.value ? pasajerosConCheckin(reserva.value) : []))
  const conCupon = computed(() => (reserva.value ? pasajerosConCupon(reserva.value) : []))
  const cantidadCupones = computed(() => conCupon.value.length)
  const hayPasajerosConCheckin = computed(() => conCheckin.value.length > 0)

  const correoEnvio = computed(() =>
    hayPasajerosConCheckin.value ? (reserva.value?.correoContacto ?? '') : formulario.correo.trim(),
  )

  const errorCorreo = computed(() => {
    if (!intentoEnviar.value || cantidadCupones.value === 0 || hayPasajerosConCheckin.value) return ''
    if (!formulario.correo.trim()) return 'Ingresa el correo donde enviaremos los cupones.'
    if (!esCorreoValido(formulario.correo)) return 'Ingresa un correo válido, por ejemplo nombre@correo.cl.'
    return ''
  })

  const codigoEjemplo = computed(() => (reserva.value ? codigoCupon(reserva.value.pnr, 0) : ''))
  const vencimientoEjemplo = computed(() => sumarMeses(ahora.value, MESES_VIGENCIA_CUPON))

  function dentroDelPlazo(): boolean {
    return !!reserva.value && puedeCancelarOnline(reserva.value, ahora.value, MINUTOS_LIMITE_CANCELACION_ONLINE)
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
      formulario.correo = datos.correoContacto
      if (datos.estado !== 'CONFIRMADA') {
        mensajeErrorCarga.value = `La reserva ${datos.pnr} ya no está vigente, así que no se puede cancelar.`
        paso.value = 'error-carga'
      } else {
        paso.value = dentroDelPlazo() ? 'revision' : 'fuera-de-plazo'
      }
    } catch (error) {
      mensajeErrorCarga.value = mensajeDeError(error)
      paso.value = 'error-carga'
    }
  }

  function abrirConfirmacion() {
    intentoEnviar.value = true
    if (!dentroDelPlazo()) return irAFueraDePlazo()
    if (hayPasajerosConCheckin.value ? !formulario.aceptaSinCupon : !formulario.aceptaCondiciones) return
    if (errorCorreo.value) return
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
        correoEnvio: correoEnvio.value,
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
        mensajeErrorCarga.value = mensajeDeError(error)
        paso.value = 'error-carga'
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
    modalAbierto,
    procesando,
    formulario,
    conCheckin,
    conCupon,
    cantidadCupones,
    hayPasajerosConCheckin,
    correoEnvio,
    errorCorreo,
    codigoEjemplo,
    vencimientoEjemplo,
    cargar,
    abrirConfirmacion,
    cerrarConfirmacion,
    confirmarCancelacion,
  }
}
