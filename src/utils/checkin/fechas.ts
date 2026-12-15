
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function aFecha(valor: Date | string): Date {
  return typeof valor === 'string' ? new Date(valor) : valor
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function formatearHora(valor: Date | string): string {
  const fecha = aFecha(valor)
  const horas = String(fecha.getHours()).padStart(2, '0')
  const minutos = String(fecha.getMinutes()).padStart(2, '0')
  return `${horas}:${minutos}`
}

export function formatearFecha(valor: Date | string): string {
  const fecha = aFecha(valor)
  return `${fecha.getDate()} ${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`
}

export function formatearFechaConDia(valor: Date | string): string {
  const fecha = aFecha(valor)
  return `${DIAS[fecha.getDay()]} ${formatearFecha(fecha)}`
}

export function formatearSalida(valor: Date | string): string {
  const fecha = aFecha(valor)
  const dia = `${DIAS[fecha.getDay()]} ${fecha.getDate()} ${MESES[fecha.getMonth()]}`
  return `${capitalizar(dia)} · ${formatearHora(fecha)}`
}

export function formatearFechaHora(valor: Date | string): string {
  return `${capitalizar(formatearFechaConDia(valor))} · ${formatearHora(valor)}`
}

export function formatearDuracion(minutos: number): string {
  const total = Math.max(0, Math.floor(minutos))
  if (total < 60) return `${total} min`
  const horas = Math.floor(total / 60)
  const resto = total % 60
  return resto === 0 ? `${horas} h` : `${horas} h ${resto} min`
}

export function esMismoDia(a: Date | string, b: Date | string): boolean {
  const x = aFecha(a)
  const y = aFecha(b)
  return (
    x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate()
  )
}

export function sumarMeses(valor: Date | string, meses: number): Date {
  const origen = aFecha(valor)
  const resultado = new Date(origen)
  resultado.setDate(1)
  resultado.setMonth(resultado.getMonth() + meses)
  const ultimoDia = new Date(resultado.getFullYear(), resultado.getMonth() + 1, 0).getDate()
  resultado.setDate(Math.min(origen.getDate(), ultimoDia))
  return resultado
}
