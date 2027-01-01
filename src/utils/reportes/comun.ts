import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { obtenerSesion, usuarioActual } from '../../services/cuentas/inicioSesionService'
import { EVENTO_SESION_CAMBIADA, obtenerCredencial } from '../busqueda/autenticacionAdmin'

export type EstadoDelta = 'exito' | 'negativo' | 'neutro'

export interface ResultadoDelta {
  texto: string
  anterior: string
  estado: EstadoDelta
}

export function usarTokenAdministrador(obtenerPropToken: () => string | undefined) {
  const tokenCompartido = ref<string | undefined>()

  async function sincronizarTokenCompartido() {
    tokenCompartido.value = await obtenerCredencial().catch(() => undefined)
  }

  onMounted(() => {
    void sincronizarTokenCompartido()
    window.addEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
  })

  onBeforeUnmount(() => {
    window.removeEventListener(EVENTO_SESION_CAMBIADA, sincronizarTokenCompartido)
  })

  return computed(() => {
    const tokenProp = obtenerPropToken()
    if (tokenProp) return tokenProp
    if (usuarioActual.value) {
      return usuarioActual.value.rol === 'ADMINISTRADOR' ? obtenerSesion()?.credencialAcceso : undefined
    }
    return tokenCompartido.value
  })
}

export function formatearEntero(valor: number): string {
  return new Intl.NumberFormat('es-CL').format(Math.round(valor))
}

export function formatearClp(valor: number): string {
  return `$${formatearEntero(valor)}`
}

export function formatearClpCompacto(valor: number): string {
  if (valor >= 1_000_000_000) return `$${(valor / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`
  if (valor >= 1_000_000) return `$${(valor / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (valor >= 1_000) return `$${Math.round(valor / 1_000)}K`
  return `$${Math.round(valor)}`
}

export function formatearDelta(
  actual: number,
  valor: number | null | undefined,
  modo: 'porcentaje' | 'entero' | 'clp',
): ResultadoDelta {
  if (valor === null || valor === undefined) {
    return { texto: 'Sin período previo', anterior: '', estado: 'neutro' }
  }

  if (modo === 'porcentaje') {
    const anterior = Math.max(0, Math.min(100, actual - valor))
    const estado: EstadoDelta = valor === 0 ? 'neutro' : valor > 0 ? 'exito' : 'negativo'
    const signo = valor > 0 ? '+' : ''
    return {
      anterior: `${anterior.toFixed(1)}%`,
      texto: `${signo}${valor.toFixed(1)}%`,
      estado,
    }
  }

  const factor = 1 + valor / 100
  if (factor <= 0.0001) {
    return {
      anterior: '',
      texto: `${valor > 0 ? '+' : ''}${valor.toFixed(1)}%`,
      estado: valor === 0 ? 'neutro' : valor > 0 ? 'exito' : 'negativo',
    }
  }

  const anterior = Math.max(0, Math.round(actual / factor))
  const diferencia = Math.round(actual) - anterior
  const estado: EstadoDelta = diferencia === 0 ? 'neutro' : diferencia > 0 ? 'exito' : 'negativo'
  const signo = diferencia > 0 ? '+' : diferencia < 0 ? '-' : ''

  if (modo === 'clp') {
    return {
      anterior: `$${formatearEntero(anterior)}`,
      texto: `${signo}$${formatearEntero(Math.abs(diferencia))}`,
      estado,
    }
  }

  return {
    anterior: formatearEntero(anterior),
    texto: `${signo}${formatearEntero(Math.abs(diferencia))}`,
    estado,
  }
}

export function construirSparkline(valores: number[]): string {
  if (valores.length === 0) return ''
  if (valores.length === 1) return '2,11 58,11'
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const rango = max - min
  return valores
    .map((valor, i) => {
      const x = 2 + (i / (valores.length - 1)) * 56
      const y = rango === 0 ? 11 : 19 - ((valor - min) / rango) * 16
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

export function trazoSuave(coords: { x: number; y: number }[]): string {
  if (coords.length === 0) return ''
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] ?? coords[i]
    const p1 = coords[i]
    const p2 = coords[i + 1]
    const p3 = coords[i + 2] ?? p2
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

export function calcularEtiquetasEjeX(
  puntos: { fechaEtiqueta: string; cx: number }[],
  anchoSvg: number,
  maxEtiquetas = 7,
): { texto: string; izquierda: number }[] {
  const n = puntos.length
  if (!n) return []
  const total = Math.min(maxEtiquetas, n)
  const indices: number[] = []
  if (total === 1) {
    indices.push(0)
  } else {
    for (let k = 0; k < total; k++) {
      indices.push(Math.round((k * (n - 1)) / (total - 1)))
    }
  }
  return indices.map((idx) => ({
    texto: puntos[idx].fechaEtiqueta,
    izquierda: (puntos[idx].cx / anchoSvg) * 100,
  }))
}

export function calcularSegmentosDonut<T extends { porcentaje: number }>(
  elementos: T[],
  radio = 54,
): (T & { dasharray: string; dashoffset: string })[] {
  const circunferencia = 2 * Math.PI * radio
  const activos = elementos.filter((e) => e.porcentaje > 0)
  const total = activos.reduce((acc, e) => acc + e.porcentaje, 0) || 100
  let acumulado = 0
  return activos.map((item) => {
    const fraccion = item.porcentaje / total
    const longitud = Math.max(0, fraccion * circunferencia - 2)
    const offset = -acumulado * circunferencia
    acumulado += fraccion
    return {
      ...item,
      dasharray: `${longitud.toFixed(2)} ${circunferencia.toFixed(2)}`,
      dashoffset: offset.toFixed(2),
    }
  })
}
