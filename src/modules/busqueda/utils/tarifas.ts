import type { Cabina, Itinerario, Pack, Tarifa } from '../services/vuelos'
import { fechaCorta, horaLocal } from './formato'

export interface OpcionVuelo {
  id: string
  vuelo: Itinerario
  tarifas: Tarifa[]
  tarifa: Tarifa
}

// Para una conexión, la clase elegida debe estar disponible en todos los tramos.
export function opcionesPorCabina(vuelos: Itinerario[], cabina: Cabina): OpcionVuelo[] {
  return vuelos.flatMap(vuelo => {
    const tarifas = vuelo.tarifas
      .filter(t => vuelo.tramos.length > 0 && t.tramos.length === vuelo.tramos.length
        && t.tramos.every(tramo => tramo.claseCabina === cabina))
      .sort((a, b) => a.precioPorPasajero - b.precioPorPasajero)
    const tarifa = tarifas[0]
    if (!tarifa) return []
    const id = vuelo.tramos.map(t => t.vueloId).join('-')
    return [{ id, vuelo, tarifas, tarifa }]
  })
}

export function equipaje(pack: Pack) {
  const piezas = pack.piezasBodegaIncluidas
  const cabina = pack.incluyeEquipajeCabina ? 'Equipaje de mano' : 'Artículo personal'
  if (!piezas) return cabina
  const bodega = piezas + (piezas === 1 ? ' maleta' : ' maletas') + ' en bodega de ' + pack.kgPorPiezaBodega + ' kg'
  return cabina + ' y ' + bodega
}

export function beneficios(pack: Pack) {
  return [
    pack.incluyeEmbarquePrioritario && 'Embarque prioritario',
    pack.incluyeSeleccionAsiento && 'Selección de asiento',
    pack.permiteCambios && 'Cambios permitidos',
  ].filter(extra => extra !== false)
}

export function nombreVuelo(vuelo: Itinerario) {
  return horaLocal(vuelo.horarioSalida) + ' ' + vuelo.tramos[0]?.origenCodigoIata
    + '–' + vuelo.tramos.at(-1)?.destinoCodigoIata
}

export function llegada(vuelo: Itinerario) {
  const fecha = vuelo.horarioLlegada.slice(0, 10)
  return horaLocal(vuelo.horarioLlegada) + (fecha === vuelo.horarioSalida.slice(0, 10) ? '' : ' · ' + fechaCorta(fecha, false))
}
