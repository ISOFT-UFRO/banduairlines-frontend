import { ErrorCancelacion, type CancelacionService } from './cancelacionService'
import { mensajePorDefecto } from './erroresApi'


export function crearCancelacionServiceHttp(): CancelacionService {
  const noDisponible = () =>
    Promise.reject(new ErrorCancelacion('SERVICIO_NO_DISPONIBLE', mensajePorDefecto('SERVICIO_NO_DISPONIBLE')))

  return {
    obtenerReserva: noDisponible,
    cancelarReserva: noDisponible,
  }
}
