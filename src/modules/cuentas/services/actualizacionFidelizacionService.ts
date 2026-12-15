import { solicitarConSesion } from './inicioSesionService'

import {
  crearServicioFidelizacion,
  mensajeFidelizacion
} from './fidelizacionResumenService'

import type {
  PaginaMovimientos,
  ResumenFidelizacion
} from './fidelizacionResumenService'

export interface ActualizacionFidelizacion {
  resumen: ResumenFidelizacion | null
  historial: PaginaMovimientos | null
  errorResumen: string | null
  errorHistorial: string | null
}

const servicio = crearServicioFidelizacion(
  solicitarConSesion
)

export async function actualizarFidelizacionTrasCanje(
): Promise<ActualizacionFidelizacion> {
  const [resultadoResumen, resultadoHistorial] =
    await Promise.allSettled([
      servicio.resumen(),
      servicio.movimientos(0, 20)
    ])

  let resumen: ResumenFidelizacion | null = null
  let historial: PaginaMovimientos | null = null

  let errorResumen: string | null = null
  let errorHistorial: string | null = null

  if (resultadoResumen.status === 'fulfilled') {
    resumen = resultadoResumen.value
  } else {
    errorResumen = mensajeFidelizacion(
      resultadoResumen.reason,
      'No fue posible actualizar tu saldo de puntos.'
    )
  }

  if (resultadoHistorial.status === 'fulfilled') {
    historial = resultadoHistorial.value
  } else {
    errorHistorial = mensajeFidelizacion(
      resultadoHistorial.reason,
      'No fue posible actualizar tu historial de movimientos.'
    )
  }

  return {
    resumen,
    historial,
    errorResumen,
    errorHistorial
  }
}