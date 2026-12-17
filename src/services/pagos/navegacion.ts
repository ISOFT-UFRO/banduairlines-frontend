import { getCurrentInstance, inject } from 'vue'
import { routerKey, type LocationQuery } from 'vue-router'
import { pagosService } from './pagosService'
import { obtenerReservaEnCurso, obtenerTokenCompra } from './sesion'

// CONTRATO CON RESERVAS (composables/reservas/navegacion.ts). Al volver de la pasarela:
//   - Pago aprobado o en proceso: /reserva/confirmacion?id={reservaId}
//   - Pago rechazado o con tiempo agotado, para reintentar: /reserva#resumen
export const RUTA_REINTENTO = '/reserva#resumen'
export const RUTA_INICIO = '/'

export function urlConfirmacion(reservaId: number): string {
  return `/reserva/confirmacion?id=${reservaId}`
}

/** Texto de la query si viene una sola vez; un parámetro repetido se ignora. */
export function textoQuery(query: LocationQuery, nombre: string): string | null {
  const valor = query[nombre]
  return typeof valor === 'string' ? valor : null
}

/** Id positivo de la query, o null si no viene, se repite o no es válido. */
export function idQuery(query: LocationQuery, nombre: string): number | null {
  const id = Number(textoQuery(query, nombre) ?? NaN)
  return Number.isInteger(id) && id > 0 ? id : null
}

/** Solo se navega a Flow por http(s) o a un fragmento: nunca a javascript: u otros esquemas. */
export function urlFlowSegura(valor: string | null): string {
  if (!valor) return ''
  if (valor.startsWith('#')) return valor
  try {
    const url = new URL(valor)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

/**
 * Destino tras volver de Flow. El backend redirige a /pago/resultado?pagoId={id}; con ese id se
 * consulta el estado del pago. Un invitado se autoriza con el X-Compra-Token de la compra en curso.
 */
export async function resolverDestinoRetorno(pagoId: number | null, reservaId: number | null): Promise<string> {
  const reserva = reservaId ?? obtenerReservaEnCurso()
  if (pagoId !== null) {
    try {
      const pago = await pagosService.obtenerPago(pagoId, obtenerTokenCompra(reserva))
      return pago.estado === 'RECHAZADO'
        ? `/pago/error?reservaId=${pago.reservaId}`
        : urlConfirmacion(pago.reservaId)
    } catch {
      // Sin el estado del pago, la confirmación de Reservas consulta y espera por su cuenta.
    }
  }
  return reserva !== null ? urlConfirmacion(reserva) : RUTA_INICIO
}

/** Destino de "Volver a intentar": el resumen de la compra si hay una en curso; si no, el inicio. */
export function destinoReintento(reservaId: number | null): string {
  return reservaId !== null || obtenerReservaEnCurso() !== null ? RUTA_REINTENTO : RUTA_INICIO
}

/**
 * Para usar en setup(). Devuelve el router (o null si la vista se monta sin él) y si el padre escucha
 * un evento: cuando lo escucha, el padre decide la navegación y la vista no navega por su cuenta.
 */
export function usarNavegacionPagos() {
  const router = inject(routerKey, null)
  const instancia = getCurrentInstance()
  const escuchaPadre = (evento: string) => {
    const nombre = 'on' + evento[0].toUpperCase() + evento.slice(1)
    return Boolean(instancia?.vnode.props?.[nombre])
  }
  return { router, escuchaPadre }
}
