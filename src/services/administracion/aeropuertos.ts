import { solicitar } from './api'
import type { Aeropuerto } from './rutas'

export interface DatosAeropuerto {
  codigoIata: string
  nombre: string
  ciudad: string
  pais: string
}

export function crearAeropuerto(input: DatosAeropuerto) {
  // Docker expone el alta en el controlador de ejemplo de Integración.
  return solicitar<Aeropuerto>('/ejemplo/aeropuertos', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}
