import type { DatosBoleta } from '../../components/pagos/BoletaElectronica.vue'
import type { BoletaApi, EstadoPago } from '../../types/pagos/pagos'

// Datos fijos del emisor (los mismos que imprime el encabezado de BoletaElectronica).
const RUT_EMISOR = '76.543.210-8'
const ZONA = 'America/Santiago'
const TASA_IVA = 0.19

const ESTADOS: Record<EstadoPago, string> = {
  PAGADO: 'PAGO APROBADO',
  PENDIENTE: 'PAGO PENDIENTE',
  RECHAZADO: 'PAGO RECHAZADO',
}

const FORMAS_EMISION: Record<string, string> = { VENTA_WEB: 'Venta Web' }

function partesFecha(iso: string) {
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return { dia: '', hora: '' }
  const dia = new Intl.DateTimeFormat('es-CL', { timeZone: ZONA, day: '2-digit', month: '2-digit', year: 'numeric' })
    .format(fecha)
    .replace(/\//g, '-')
  const hora = new Intl.DateTimeFormat('es-CL', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false })
    .format(fecha)
  return { dia, hora: `${hora} hrs.` }
}

/** Traduce la boleta del backend al formato que dibuja BoletaElectronica. */
export function aDatosBoleta(boleta: BoletaApi): DatosBoleta {
  const { dia, hora } = partesFecha(boleta.fechaEmision)
  const pasajeros = boleta.pasajeros.join(', ')
  // Las líneas y el total llegan desde Reservas con IVA incluido; el descuento ya viene como
  // línea DESCUENTO negativa, así que no se agrega otra vez.
  const items = boleta.lineas.map((linea) => ({
    cantidad: 1,
    descripcion: linea.descripcion || linea.concepto,
    pasajero: linea.concepto === 'DESCUENTO' ? '' : pasajeros,
    precioUnitarioCLP: linea.montoCLP,
    montoCLP: linea.montoCLP,
  }))
  // La boleta desglosa el total: neto = total / 1,19 (redondeado al peso) e IVA = total - neto,
  // de modo que neto + IVA siempre suma exactamente el total cobrado.
  const montoNetoCLP = Math.round(boleta.totalCLP / (1 + TASA_IVA))
  const medio = boleta.pago.medioPago
  const formaPago = ['Flow', medio?.nombre, medio?.ultimosDigitos ? `····${medio.ultimosDigitos}` : '']
    .filter(Boolean)
    .join(' · ')

  return {
    rutEmisor: RUT_EMISOR,
    numeroBoleta: boleta.numeroBoleta,
    fechaEmision: dia,
    horaEmision: hora,
    formaEmision: FORMAS_EMISION[boleta.formaEmision] ?? boleta.formaEmision,
    receptorNombre: boleta.receptor,
    receptorRut: '',
    receptorDireccion: '',
    codigoReserva: boleta.codigoReserva,
    itinerario: [],
    condicionTarifa: '',
    billeteIata: '',
    items,
    montoNetoCLP,
    ivaCLP: boleta.totalCLP - montoNetoCLP,
    totalCLP: boleta.totalCLP,
    formaPago,
    ordenFlow: boleta.pago.ordenFlow ? `#${boleta.pago.ordenFlow}` : '—',
    estadoPago: ESTADOS[boleta.pago.estado] ?? boleta.pago.estado,
  }
}
