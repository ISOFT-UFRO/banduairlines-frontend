<script setup lang="ts">
import type { MovimientoPuntos } from '../../services/cuentas/fidelizacionResumenService'

defineProps<{ movimientos: MovimientoPuntos[]; mensajeVacio: string }>()

const tipos: Record<MovimientoPuntos['tipo'], string> = {
  ACUMULACION: 'Acumulación', CANJE: 'Canje', AJUSTE: 'Ajuste', EXPIRACION: 'Expiración',
}
const puntos = new Intl.NumberFormat('es-CL', { signDisplay: 'exceptZero' })
const formatoFecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' })
function fecha(iso: string) {
  const valor = new Date(iso)
  return Number.isNaN(valor.getTime()) ? 'Fecha no disponible' : formatoFecha.format(valor)
}
</script>

<template>
  <p v-if="!movimientos.length" class="vacio">{{ mensajeVacio }}</p>
  <ul v-else class="movimientos">
    <li v-for="mov in movimientos" :key="mov.tipo + ':' + mov.idMovimiento">
      <div>
        <b>{{ mov.descripcion || tipos[mov.tipo] }}</b>
        <span>{{ tipos[mov.tipo] }} · <time :datetime="mov.fecha">{{ fecha(mov.fecha) }}</time></span>
        <span v-if="mov.codigoPNR">Reserva: {{ mov.codigoPNR }}</span>
      </div>
      <strong :class="{ negativo: mov.cantidadPuntos < 0 }">{{ puntos.format(mov.cantidadPuntos) }} pts</strong>
    </li>
  </ul>
</template>

<style scoped>
.vacio { margin: 0; color: var(--color-text-secondary); }
.movimientos { list-style: none; margin: 0; padding: 0; }
li { border-top: 1px solid var(--color-border); padding: 12px 0; display: flex; justify-content: space-between; gap: 14px; overflow-wrap: anywhere; }
li div { min-width: 0; display: grid; gap: 2px; }
span { color: var(--color-text-secondary); font-size: var(--font-size-sm); }
strong { color: var(--color-success); white-space: nowrap; }
strong.negativo { color: var(--color-danger); }
</style>
