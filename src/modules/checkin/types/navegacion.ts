
export type DestinoNavegacion =
  | 'detalle-reserva'
  | 'mis-reservas'
  | 'inicio'
  | 'reservar-vuelos'

export interface ElementoMigaPan {
  etiqueta: string
  destino?: DestinoNavegacion
}
