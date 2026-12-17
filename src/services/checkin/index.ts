import type { CancelacionService } from './cancelacionService'
import { crearCancelacionServiceHttp } from './cancelacionServiceHttp'
import { crearCancelacionServiceMock, escenarioDesdeUrl } from './cancelacionServiceMock'
import type { ItinerarioService } from './itinerarioService'
import { crearItinerarioServiceMock } from './itinerarioServiceMock'

export const MODO_FUENTE: 'mock' | 'http' = import.meta.env.VITE_CHECKIN_FUENTE === 'http' ? 'http' : 'mock'

export const cancelacionService: CancelacionService =
  MODO_FUENTE === 'http' ? crearCancelacionServiceHttp() : crearCancelacionServiceMock(escenarioDesdeUrl())

export const itinerarioService: ItinerarioService = crearItinerarioServiceMock()

export * from './cancelacionService'
export * from './itinerarioService'
