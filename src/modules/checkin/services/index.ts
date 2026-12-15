import type { CancelacionService } from './cancelacionService'
import { crearCancelacionServiceHttp } from './cancelacionServiceHttp'
import { crearCancelacionServiceMock, escenarioDesdeUrl } from './cancelacionServiceMock'

export const MODO_FUENTE: 'mock' | 'http' = import.meta.env.VITE_CHECKIN_FUENTE === 'http' ? 'http' : 'mock'

export const cancelacionService: CancelacionService =
  MODO_FUENTE === 'http' ? crearCancelacionServiceHttp() : crearCancelacionServiceMock(escenarioDesdeUrl())

export * from './cancelacionService'
