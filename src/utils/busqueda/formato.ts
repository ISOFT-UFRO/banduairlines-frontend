import type { PasajerosBusqueda } from '../../types/busqueda/pasajeros'

const moneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })
const dia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Santiago',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const diaMes = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' })
const diaSemana = new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })

export const precioClp = (precio: number) => moneda.format(precio)

export function etiquetaPasajeros({ cantidadAdultos, cantidadNinos, cantidadBebes }: PasajerosBusqueda) {
  if (cantidadNinos || cantidadBebes) return (cantidadAdultos + cantidadNinos + cantidadBebes) + ' pasajeros'
  return cantidadAdultos === 1 ? '1 adulto' : cantidadAdultos + ' adultos'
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

export function fechaCorta(fecha: string, conDia = true) {
  const partes = (conDia ? diaSemana : diaMes).formatToParts(new Date(fecha + 'T12:00:00'))
  const texto = partes.filter(p => p.type !== 'literal').map(p => p.value.replace('.', '')).join(' ')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
