
export type DestinoNavegacion =
  | 'detalle-reserva'
  | 'itinerario'
  | 'mis-reservas'
  | 'inicio'
  | 'reservar-vuelos'

export interface ElementoMigaPan {
  etiqueta: string
  destino?: DestinoNavegacion
}
