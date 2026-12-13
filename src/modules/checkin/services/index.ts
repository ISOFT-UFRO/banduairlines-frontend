import type { CancelacionService } from './cancelacionService'
import { crearCancelacionServiceMock, escenarioDesdeUrl } from './cancelacionServiceMock'

export const cancelacionService: CancelacionService = crearCancelacionServiceMock(escenarioDesdeUrl())

export * from './cancelacionService'
