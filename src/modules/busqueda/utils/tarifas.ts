import { CLASES_CABINA, ORDEN_PACKS } from '../constants/tarifas'
import type { ClaseCabina, PackTarifario, TarifaItinerario } from '../types/tarifas'

export interface Beneficio {
  incluido: boolean
  texto: string
}

/** Clase de cabina de la tarifa, o null si los tramos combinan clases distintas. */
export function claseDeTarifa(tarifa: TarifaItinerario): ClaseCabina | null {
  const clases = new Set(tarifa.tramos.map(tramo => tramo.claseCabina))
  return clases.size === 1 ? tarifa.tramos[0]!.claseCabina : null
}

/** Clases de cabina con tarifas para todo el itinerario, en orden Economy → Business. */
export function clasesDisponibles(tarifas: TarifaItinerario[]) {
  const presentes = new Set(tarifas.map(claseDeTarifa))
  return CLASES_CABINA.filter(({ clase }) => presentes.has(clase))
}

function posicionPack(pack: PackTarifario) {
  const posicion = ORDEN_PACKS.indexOf(pack.nombre.trim().toLowerCase())
  return posicion === -1 ? ORDEN_PACKS.length : posicion
}

/** Tarifas de una clase, ordenadas como en el diseño (Light, Plus, Top). */
export function tarifasDeClase(tarifas: TarifaItinerario[], clase: ClaseCabina) {
  return tarifas
    .filter(tarifa => claseDeTarifa(tarifa) === clase)
    .sort((a, b) => posicionPack(a.pack) - posicionPack(b.pack) || a.precioPorPasajero - b.precioPorPasajero)
}

function unirFrases(frases: string[]) {
  if (frases.length < 2) return frases.join('')
  return frases.slice(0, -1).join(', ') + ' y ' + frases.at(-1)
}

/** Lista de beneficios del pack para mostrar en su columna. */
export function beneficiosPack(pack: PackTarifario): Beneficio[] {
  const beneficios: Beneficio[] = [
    pack.incluyeEquipajeCabina
      ? { incluido: true, texto: 'Equipaje de mano' }
      : { incluido: false, texto: 'Sin equipaje de mano' },
  ]

  const piezas = pack.piezasBodegaIncluidas ?? 0
  if (piezas > 0) {
    const kilos = pack.kgPorPiezaBodega ? ' ' + pack.kgPorPiezaBodega + ' kg' : ''
    beneficios.push({ incluido: true, texto: `${piezas} ${piezas === 1 ? 'maleta' : 'maletas'} en bodega${kilos}` })
  } else {
    beneficios.push({ incluido: false, texto: 'Sin maleta en bodega' })
  }

  const extras = [
    pack.incluyeSeleccionAsiento && 'selección de asiento',
    pack.incluyeEmbarquePrioritario && 'embarque prioritario',
    pack.permiteCambios && 'cambios',
  ].filter((extra): extra is string => typeof extra === 'string')
  if (extras.length) {
    const texto = unirFrases(extras)
    beneficios.push({ incluido: true, texto: texto[0]!.toUpperCase() + texto.slice(1) })
  }

  return beneficios
}
