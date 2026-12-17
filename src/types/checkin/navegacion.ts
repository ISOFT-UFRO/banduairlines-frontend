
export type DestinoNavegacion =
  | 'detalle-reserva'
  | 'mis-reservas'
  | 'inicio'
  | 'reservar-vuelos'
  | 'iniciar-sesion'
  | 'buscar-reserva'

export interface ElementoMigaPan {
  etiqueta: string
  destino?: DestinoNavegacion
}
