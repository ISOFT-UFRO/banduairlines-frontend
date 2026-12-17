import type { ClaseCabina } from '../../types/busqueda/tarifas'

export const CLASES_CABINA: { clase: ClaseCabina; etiqueta: string }[] = [
  { clase: 'ECONOMY', etiqueta: 'Economy' },
  { clase: 'PREMIUM_ECONOMY', etiqueta: 'Premium Economy' },
  { clase: 'BUSINESS', etiqueta: 'Business' },
]

/** Orden en que se muestran los packs que envía el back, de menor a mayor beneficio. */
export const ORDEN_PACKS = ['basic', 'light', 'full']
