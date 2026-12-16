import { fechaHoraLocalActual, promociones } from './catalogos'

export async function contarPromocionesVigentes(signal: AbortSignal) {
  const records = await promociones.list(signal, true)
  const now = fechaHoraLocalActual()
  return records.filter(record => record.vigenteDesde <= now && record.vigenteHasta >= now).length
}
