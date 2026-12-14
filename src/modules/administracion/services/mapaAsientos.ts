import type { DatosAsiento } from './aeronaves'

export const letrasAsientos = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
export const primeraFilaPlantilla = 10
export const columnasPlantilla = letrasAsientos.slice(0, 6)

export function crearBorradorAsiento(fila: number, letra: string, claseCabina: DatosAsiento['claseCabina'] = 'ECONOMY'): DatosAsiento {
  return { fila, letra, claseCabina, esPreferente: false }
}

export function mapaAsientosPredeterminado() {
  return Array.from({ length: 10 }, (_, index) =>
    columnasPlantilla.map(letter => crearBorradorAsiento(primeraFilaPlantilla + index, letter)),
  ).flat()
}

