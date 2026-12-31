export interface RangoFechas {
  desde: string
  hasta: string
}

export interface FiltroAplicadoReporte {
  desde?: string
  hasta?: string
  rutaId?: number | ''
  rutaEtiqueta?: string
  claseCabina?: '' | 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS'
  packTarifarioId?: number | ''
  packEtiqueta?: string
  pasarela?: string
  estadoPago?: '' | 'PAGADO' | 'PENDIENTE' | 'RECHAZADO'
  nivelSocio?: '' | 'BASICO' | 'PLATA' | 'ORO'
  promocionId?: number | ''
  promocionEtiqueta?: string
}

export function etiquetaPeriodoAplicado(desde: string, hasta: string): string {
  return desde === hasta ? desde : `${desde} — ${hasta}`
}

export function imprimirReportePdf(alFinalizar?: () => void) {
  window.setTimeout(() => {
    window.print()
    alFinalizar?.()
  }, 150)
}

export function detectarPeriodoInicial(
  desde?: string,
  hasta?: string,
  calcularRango?: (p: '30d' | '14d' | '7d') => RangoFechas,
): { periodo: '30d' | '14d' | '7d' | 'custom'; rangoPersonalizado: RangoFechas | null } {
  if (!desde || !hasta || !calcularRango) {
    return { periodo: '30d', rangoPersonalizado: null }
  }
  for (const p of ['30d', '14d', '7d'] as const) {
    const r = calcularRango(p)
    if (r.desde === desde && r.hasta === hasta) {
      return { periodo: p, rangoPersonalizado: null }
    }
  }
  return { periodo: 'custom', rangoPersonalizado: { desde, hasta } }
}

export function fechaLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function semana(fecha: string) {
  const lunes = new Date(`${fecha}T12:00:00`)
  lunes.setDate(lunes.getDate() - (lunes.getDay() + 6) % 7)
  const domingo = new Date(lunes)
  domingo.setDate(lunes.getDate() + 6)
  return { fechaInicio: fechaLocal(lunes), fechaFin: fechaLocal(domingo) }
}

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export type GranularidadSerie = 'dia' | 'mes' | 'anio'

export function formatearFechaVisual(iso: string): string {
  const partes = iso.split('-')
  if (partes.length !== 3) return iso
  return `${partes[2]}/${partes[1]}/${partes[0]}`
}

export function formatearFechaCortaTitulo(iso: string, incluirAnio = false): string {
  const partes = iso.split('-')
  if (partes.length !== 3) return iso
  const mes = MESES_CORTOS[Number(partes[1]) - 1] ?? partes[1]
  return incluirAnio ? `${partes[2]} ${mes} ${partes[0]}` : `${partes[2]} ${mes}`
}

export function etiquetaRangoGrafico(desde: string, hasta: string): string {
  const mismoAnio = desde.slice(0, 4) === hasta.slice(0, 4)
  return `${formatearFechaCortaTitulo(desde, !mismoAnio)} - ${formatearFechaCortaTitulo(hasta, !mismoAnio)}`
}

export function textoGranularidad(
  granularidad: GranularidadSerie,
  forma: 'ms' | 'mp' | 'fs' = 'mp',
): string {
  if (granularidad === 'dia') {
    return forma === 'ms' ? 'Diario' : forma === 'fs' ? 'Diaria' : 'Diarios'
  }
  if (granularidad === 'mes') {
    return forma === 'ms' || forma === 'fs' ? 'Mensual' : 'Mensuales'
  }
  return forma === 'ms' || forma === 'fs' ? 'Anual' : 'Anuales'
}

function parsearIsoMediodia(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const fecha = new Date(`${iso}T12:00:00`)
  return Number.isNaN(fecha.getTime()) ? null : fecha
}

export function determinarGranularidad(desde: string, hasta: string): GranularidadSerie {
  const inicio = parsearIsoMediodia(desde)
  const fin = parsearIsoMediodia(hasta)
  if (!inicio || !fin || fin < inicio) return 'dia'
  const dias = Math.floor((fin.getTime() - inicio.getTime()) / 86_400_000) + 1
  if (dias <= 45) return 'dia'
  if (dias <= 548) return 'mes'
  return 'anio'
}

export function construirCubetasPeriodo(
  desde: string,
  hasta: string,
  granularidad: GranularidadSerie,
): { clave: string; etiqueta: string }[] {
  const inicio = parsearIsoMediodia(desde)
  const fin = parsearIsoMediodia(hasta)
  if (!inicio || !fin || fin < inicio) return []

  const cubetas: { clave: string; etiqueta: string }[] = []
  const hoyIso = fechaLocal(new Date())

  if (granularidad === 'dia') {
    const cursor = new Date(inicio)
    let guard = 0
    while (cursor <= fin && guard < 90) {
      const iso = fechaLocal(cursor)
      cubetas.push({
        clave: iso,
        etiqueta: iso === hoyIso ? 'Hoy' : formatearFechaCortaTitulo(iso, false),
      })
      cursor.setDate(cursor.getDate() + 1)
      guard += 1
    }
    return cubetas
  }

  if (granularidad === 'mes') {
    let anio = inicio.getFullYear()
    let mes = inicio.getMonth()
    const anioFin = fin.getFullYear()
    const mesFin = fin.getMonth()
    let guard = 0
    while ((anio < anioFin || (anio === anioFin && mes <= mesFin)) && guard < 36) {
      const clave = `${anio}-${String(mes + 1).padStart(2, '0')}`
      cubetas.push({
        clave,
        etiqueta: `${MESES_CORTOS[mes]} ${anio}`,
      })
      mes += 1
      if (mes > 11) {
        mes = 0
        anio += 1
      }
      guard += 1
    }
    return cubetas
  }

  const anioIni = inicio.getFullYear()
  const anioFin = fin.getFullYear()
  for (let anio = anioIni; anio <= anioFin && anio - anioIni < 50; anio += 1) {
    const texto = String(anio)
    cubetas.push({ clave: texto, etiqueta: texto })
  }
  return cubetas
}

export function agruparSerieTemporal<TOrigen extends { fecha: string }, TDestino>(
  serie: TOrigen[],
  desde: string,
  hasta: string,
  crearVacio: (clave: string, etiqueta: string) => TDestino,
  acumular: (destino: TDestino, item: TOrigen) => void,
  finalizar?: (destino: TDestino) => void,
): { granularidad: GranularidadSerie; items: TDestino[] } {
  const granularidad = determinarGranularidad(desde, hasta)
  const cubetas = construirCubetasPeriodo(desde, hasta, granularidad)
  const mapa = new Map<string, TDestino>()

  for (const c of cubetas) {
    mapa.set(c.clave, crearVacio(c.clave, c.etiqueta))
  }

  for (const item of serie) {
    const clave =
      granularidad === 'dia'
        ? item.fecha
        : granularidad === 'mes'
          ? item.fecha.slice(0, 7)
          : item.fecha.slice(0, 4)
    const destino = mapa.get(clave)
    if (destino) {
      acumular(destino, item)
    }
  }

  const items = Array.from(mapa.values())
  if (finalizar) {
    for (const item of items) {
      finalizar(item)
    }
  }

  return { granularidad, items }
}
