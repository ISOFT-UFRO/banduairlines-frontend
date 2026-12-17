import { CLASES_CABINA, ORDEN_PACKS } from '../../constants/busqueda/tarifas'
import type { Itinerario } from '../../types/busqueda/itinerarios'
import type { ClaseCabina, PackTarifario, TarifaItinerario } from '../../types/busqueda/tarifas'
import { fechaCorta, horaLocal } from './formato'

export interface OpcionVuelo {
  id: string
  vuelo: Itinerario
  tarifas: TarifaItinerario[]
  tarifa: TarifaItinerario
}

export function opcionesPorCabina(vuelos: Itinerario[], cabina: ClaseCabina): OpcionVuelo[] {
  return vuelos.flatMap(vuelo => {
    const compatibles = vuelo.tarifas.filter(tarifa =>
      vuelo.tramos.length > 0 && tarifa.tramos.length === vuelo.tramos.length
      && tarifa.tramos.some(tramo => tramo.claseCabina === cabina))
    const uniformes = compatibles.filter(tarifa => claveCabina(tarifa) === cabina)
    const tarifas = (uniformes.length ? uniformes : compatibles)
      .sort((a, b) => a.precioPorPasajero - b.precioPorPasajero)
    const tarifa = tarifas[0]
    if (!tarifa) return []
    return [{ id: vuelo.tramos.map(t => t.vueloId).join('-'), vuelo, tarifas, tarifa }]
  })
}

export function equipaje(pack: PackTarifario) {
  const [cabina, bodega] = beneficiosPack(pack)
  const textoCabina = cabina?.incluido ? cabina.texto : 'Artículo personal'
  return bodega?.incluido ? textoCabina + ' y ' + bodega.texto : textoCabina
}

export function nombreVuelo(vuelo: Itinerario) {
  return horaLocal(vuelo.horarioSalida) + ' ' + vuelo.tramos[0]?.origenCodigoIata
    + '–' + vuelo.tramos.at(-1)?.destinoCodigoIata
}

export function llegada(vuelo: Itinerario) {
  const fecha = vuelo.horarioLlegada.slice(0, 10)
  return horaLocal(vuelo.horarioLlegada) + (fecha === vuelo.horarioSalida.slice(0, 10) ? '' : ' · ' + fechaCorta(fecha, false))
}

export interface Beneficio {
  incluido: boolean
  texto: string
}

export interface OpcionCabina {
  clave: string
  etiqueta: string
}

/** Clase de cada tramo de la tarifa. */
export function clasesDeTarifa(tarifa: TarifaItinerario): ClaseCabina[] {
  return tarifa.tramos.map(tramo => tramo.claseCabina)
}

/** Identifica la cabina: una clase si todos los tramos coinciden, o su combinación. */
export function claveCabina(tarifa: TarifaItinerario) {
  const clases = clasesDeTarifa(tarifa)
  return new Set(clases).size === 1 ? clases[0]! : clases.join('+')
}

export function etiquetaCabina(clave: string) {
  return clave.split('+')
    .map(clase => CLASES_CABINA.find(opcion => opcion.clase === clase)?.etiqueta ?? clase)
    .join(' + ')
}

/**
 * Cabinas con tarifas para todo el itinerario, en orden Economy → Business.
 * Si ninguna clase cubre todos los tramos, devuelve las combinaciones de clases.
 */
export function cabinasDisponibles(tarifas: TarifaItinerario[]): OpcionCabina[] {
  const claves = [...new Set(tarifas.map(claveCabina))]
  const unicas = CLASES_CABINA.map(({ clase }) => clase as string).filter(clase => claves.includes(clase))
  return (unicas.length ? unicas : claves).map(clave => ({ clave, etiqueta: etiquetaCabina(clave) }))
}

function posicionPack(pack: PackTarifario) {
  const posicion = ORDEN_PACKS.indexOf(pack.nombre.trim().toLowerCase())
  return posicion === -1 ? ORDEN_PACKS.length : posicion
}

/**
 * Nombres de los packs presentes en los resultados, para usarlos como columnas.
 * Primero los conocidos (Basic, Light, Full) y después el resto por precio.
 */
export function packsDeOpciones(opciones: { tarifas: TarifaItinerario[] }[]): string[] {
  const minimos = new Map<string, { nombre: string, pack: PackTarifario, precio: number }>()
  for (const tarifa of opciones.flatMap(opcion => opcion.tarifas)) {
    const nombre = tarifa.pack.nombre.trim()
    const clave = nombre.toLowerCase()
    const actual = minimos.get(clave)
    if (!actual) minimos.set(clave, { nombre, pack: tarifa.pack, precio: tarifa.precioPorPasajero })
    else actual.precio = Math.min(actual.precio, tarifa.precioPorPasajero)
  }
  return [...minimos.values()]
    .sort((a, b) => posicionPack(a.pack) - posicionPack(b.pack) || a.precio - b.precio)
    .map(item => item.nombre)
}

/** Tarifas de una cabina, ordenadas por pack (Basic, Light, Full) y precio. */
export function tarifasDeCabina(tarifas: TarifaItinerario[], clave: string) {
  return tarifas
    .filter(tarifa => claveCabina(tarifa) === clave)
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
