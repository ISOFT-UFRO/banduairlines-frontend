import type { CancelacionService } from './cancelacionService'
import { crearCancelacionServiceHttp } from './cancelacionServiceHttp'
import { crearCancelacionServiceMock, escenarioDesdeUrl } from './cancelacionServiceMock'
import type { ItinerarioService } from './itinerarioService'
import { crearItinerarioServiceHttp } from './itinerarioServiceHttp'
import { crearItinerarioServiceMock } from './itinerarioServiceMock'

// Por defecto se usa el backend real; los datos demo quedan solo con VITE_CHECKIN_FUENTE=mock,
// para no simular cancelaciones de reservas reales.
export const MODO_FUENTE: 'mock' | 'http' = import.meta.env.VITE_CHECKIN_FUENTE === 'mock' ? 'mock' : 'http'

export const cancelacionService: CancelacionService =
  MODO_FUENTE === 'http' ? crearCancelacionServiceHttp() : crearCancelacionServiceMock(escenarioDesdeUrl())

export const itinerarioService: ItinerarioService =
  MODO_FUENTE === 'http' ? crearItinerarioServiceHttp() : crearItinerarioServiceMock()

export * from './cancelacionService'
export * from './itinerarioService'
