import {
  crearItinerarioDemo,
  ESCENARIOS_ITINERARIO,
  type EscenarioItinerario,
} from '../../data/checkin/itinerarioMock'
import type { ItinerarioService } from './itinerarioService'

function escenarioDesdeUrl(): EscenarioItinerario {
  const valor = new URLSearchParams(window.location.search).get('escenario')
  return ESCENARIOS_ITINERARIO.find((escenario) => escenario === valor) ?? 'normal'
}

export function crearItinerarioServiceMock(demoraMs = 700): ItinerarioService {
  return {
    async obtenerItinerario(pnr) {
      const escenario = escenarioDesdeUrl()
      await new Promise((resolver) => setTimeout(resolver, demoraMs))
      if (escenario === 'error-carga') throw new Error('Servicio de itinerario no disponible')
      return crearItinerarioDemo(pnr, escenario, new Date())
    },
  }
}
