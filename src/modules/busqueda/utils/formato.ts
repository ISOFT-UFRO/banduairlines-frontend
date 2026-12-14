const moneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })
const dia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const fechaLarga = new Intl.DateTimeFormat('es-CL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

export const precioClp = (precio: number) => moneda.format(precio)

export function fechaDeViaje(fecha: string) {
  return fechaLarga.format(new Date(fecha + 'T12:00:00'))
}

export function diaDeViaje(diasDesdeHoy = 0) {
  const partes = Object.fromEntries(dia.formatToParts(new Date()).map(parte => [parte.type, parte.value]))
  const hoy = new Date(partes.year + '-' + partes.month + '-' + partes.day + 'T12:00:00Z')
  hoy.setUTCDate(hoy.getUTCDate() + diasDesdeHoy)
  return hoy.toISOString().slice(0, 10)
}

export function horaLocal(fechaHora: string) {
  return fechaHora.slice(11, 16)
}

export function duracion(minutos: number) {
  const dias = Math.floor(minutos / 1440)
  const horas = Math.floor(minutos / 60) % 24
  const resto = minutos % 60
  const partes = [dias && dias + ' d', horas && horas + ' h', resto && resto + ' min']
  return partes.filter(Boolean).join(' ') || '0 min'
}

export function escalas(cantidad: number) {
  if (cantidad === 0) return 'Directo'
  return cantidad === 1 ? '1 escala' : cantidad + ' escalas'
}
