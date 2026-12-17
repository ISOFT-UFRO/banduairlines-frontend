export interface FiltrosPagos {
  desde: string
  hasta: string
  codigoReserva: string
}

export interface ResumenBoleta {
  boletaId: number
  numeroBoleta: number
  fechaEmision: string
  codigoReserva: string
  totalCLP: number
}

interface PaginaPagos {
  contenido: ResumenBoleta[]
  pagina: number
  totalPaginas: number
  totalElementos: number
}

interface DetallePago {
  estado: string
  medioPago: { nombre: string; ultimosDigitos?: string } | null
  ordenFlow: string | null
}

interface Boleta extends ResumenBoleta {
  receptor: string
  pasajeros: string[]
  lineas: { concepto: string; descripcion: string; montoCLP: number }[]
  descuentoCLP: number
}

const base = '/api/v1/pagos'
const opciones = { method: 'GET', cache: 'no-store', redirect: 'error' } as const

export function crearServicioPagos(solicitar: <T>(ruta: string, init: RequestInit) => Promise<T>) {
  return {
    async historial(filtros: FiltrosPagos, pagina = 0) {
      const params = new URLSearchParams({ pagina: String(pagina), tamano: '10' })
      if (filtros.desde) params.set('desde', filtros.desde)
      if (filtros.hasta) params.set('hasta', filtros.hasta)
      const codigo = filtros.codigoReserva.trim().toUpperCase()
      if (codigo) params.set('codigoReserva', codigo)
      const datos = await solicitar<PaginaPagos>(base + '/boletas/historial?' + params, opciones)
      if (!Array.isArray(datos?.contenido) || !Number.isInteger(datos.totalPaginas) ||
          !Number.isInteger(datos.totalElementos) || datos.pagina !== pagina ||
          datos.contenido.some(b => !Number.isSafeInteger(b?.boletaId) || !Number.isFinite(b.totalCLP) ||
            !Number.isFinite(Date.parse(b.fechaEmision)))) {
        throw new Error('Historial incompleto.')
      }
      return datos
    },
    detalle: (id: number) => solicitar<DetallePago>(base + '/' + id, opciones),
    boleta: (id: number) => solicitar<Boleta>(base + '/boletas/' + id, opciones),
    pdf: (id: number) => solicitar<Blob>(base + '/boletas/' + id + '/pdf', {
      ...opciones, headers: { Accept: 'application/pdf' },
    }),
  }
}
