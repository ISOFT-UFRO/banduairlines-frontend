import type { PasajerosBusqueda, TipoPasajero } from '../../types/busqueda/pasajeros'

export const PASAJEROS_INICIALES: PasajerosBusqueda = {
  cantidadAdultos: 1,
  cantidadNinos: 0,
  cantidadBebes: 0,
}

export interface OpcionPasajero {
  tipo: TipoPasajero
  campo: keyof PasajerosBusqueda
  etiqueta: string
  descripcion: string
}

export const OPCIONES_PASAJEROS: OpcionPasajero[] = [
  { tipo: 'ADULTO', campo: 'cantidadAdultos', etiqueta: 'Adultos', descripcion: '12 años o más' },
  { tipo: 'NINO', campo: 'cantidadNinos', etiqueta: 'Niños', descripcion: '2 a 11 años' },
  { tipo: 'BEBE', campo: 'cantidadBebes', etiqueta: 'Bebés', descripcion: 'Menores de 2 años' },
]

export const AYUDA_BEBES = 'Los bebés viajan asociados a un adulto y no ocupan asiento individual.'
