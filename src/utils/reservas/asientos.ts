// Reglas de asientos compartidas por el mapa, las vistas y el store.

/** Forma del avión que entrega GET /reservas/{id}/tramos/{tramoId}/asientos. */
export interface GeometriaMapa {
  filas: { numero: number; asientos: { columna: string }[] }[]
  /** Columnas después de las cuales hay pasillo (p. ej. ["C"] en un 3-3). */
  pasillosDespuesDe: string[]
}

const PATRON = /^(\d+)([A-Za-z])$/

function separar(codigo: string): { fila: number; letra: string } | null {
  const partes = PATRON.exec(codigo)
  if (!partes) return null
  return { fila: Number(partes[1]), letra: (partes[2] ?? '').toUpperCase() }
}

/**
 * Misma fila, uno al lado del otro y sin pasillo de por medio. La vecindad se mide con las letras que
 * realmente tiene esa fila, igual que el backend (en una fila A C | D F, A y C son vecinos).
 */
export function sonContiguos(a: string, b: string, geometria: GeometriaMapa): boolean {
  const x = separar(a)
  const y = separar(b)
  if (!x || !y || x.fila !== y.fila) return false
  const letras = (geometria.filas.find((f) => f.numero === x.fila)?.asientos ?? []).map((s) => s.columna).sort()
  const i = letras.indexOf(x.letra)
  const j = letras.indexOf(y.letra)
  if (i === -1 || j === -1 || Math.abs(i - j) !== 1) return false
  const izquierda = letras[Math.min(i, j)] ?? ''
  return !geometria.pasillosDespuesDe.includes(izquierda)
}
