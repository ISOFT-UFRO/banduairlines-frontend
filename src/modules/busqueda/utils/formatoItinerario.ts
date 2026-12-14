const moneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })
const fechaLarga = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })

export const precioClp = (precio: number) => moneda.format(precio)

export function fechaDeViaje(fecha: string) {
  return fechaLarga.format(new Date(fecha + 'T12:00:00'))
}

export const horaLocal = (fechaHora: string) => fechaHora.slice(11, 16)

export const diaDe = (fechaHora: string) => fechaHora.slice(0, 10)

export function duracion(minutos: number) {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  return [horas && horas + ' h', resto && resto + ' min'].filter(Boolean).join(' ') || '0 min'
}

export function textoEscalas(cantidad: number) {
  if (cantidad === 0) return 'Directo'
  return cantidad === 1 ? '1 conexión' : cantidad + ' conexiones'
}

export function etiquetaCabina(cabina: string) {
  const nombres: Record<string, string> = {
    ECONOMY: 'Economy',
    PREMIUM_ECONOMY: 'Premium Economy',
    BUSINESS: 'Business',
  }
  return nombres[cabina] ?? cabina
}

export function etiquetaPasajeros(total: number) {
  return total === 1 ? '1 pasajero' : total + ' pasajeros'
}

const diaCorto = new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })

export function fechaCorta(fecha: string) {
  const texto = diaCorto.format(new Date(fecha + 'T12:00:00')).replace(/[.,]/g, '')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export function resumenPasajeros(adultos: number, ninos: number, bebes: number) {
  const partes = [
    adultos && adultos + (adultos === 1 ? ' adulto' : ' adultos'),
    ninos && ninos + (ninos === 1 ? ' niño' : ' niños'),
    bebes && bebes + (bebes === 1 ? ' bebé' : ' bebés'),
  ]
  return partes.filter(Boolean).join(', ')
}
