import type { Itinerario } from '../../types/checkin/itinerario'

export interface ItinerarioService {
  obtenerItinerario(pnr: string): Promise<Itinerario>
}
