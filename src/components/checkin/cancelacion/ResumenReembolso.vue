<script setup lang="ts">
import { computed } from 'vue'
import {
  CODIGO_CUPON_EJEMPLO,
  CONDICIONES_CUPON,
  MESES_VIGENCIA_CUPON,
  PORCENTAJE_DESCUENTO_CUPON,
} from '../../../constants/checkin/cancelacion'
import type { PackTarifario } from '../../../types/checkin/reserva'
import { pluralizar } from '../../../utils/checkin/cancelacion'
import { formatearFecha } from '../../../utils/checkin/fechas'
import AlertaAviso from '../base/AlertaAviso.vue'
import FilaDato from '../base/FilaDato.vue'
import TarjetaSeccion from '../base/TarjetaSeccion.vue'
import TarjetaCupon from './TarjetaCupon.vue'

const props = defineProps<{
  pack: PackTarifario
  cantidadCupones: number
  vencimientoEjemplo: Date
}>()

const textoCupones = computed(() =>
  props.cantidadCupones === 1 ? '1 cupón' : `${props.cantidadCupones} (uno por pasajero)`,
)
</script>

<template>
  <TarjetaSeccion titulo="Tu reembolso">
    <template v-if="pack.permiteReembolso">
      <AlertaAviso tono="info" titulo="El reembolso se entrega como cupón, no en dinero">
        En lugar de devolver el monto pagado, entregamos un cupón de {{ PORCENTAJE_DESCUENTO_CUPON }}% de
        descuento para la próxima compra de pasaje.
      </AlertaAviso>

      <dl class="resumen__datos">
        <FilaDato etiqueta="Tarifa" :valor="`${pack.nombre} · con derecho a reembolso`" />
        <FilaDato etiqueta="Cupones a emitir" :valor="textoCupones" />
        <FilaDato etiqueta="Descuento de cada cupón" :valor="`${PORCENTAJE_DESCUENTO_CUPON}% en 1 pasaje`" />
        <FilaDato etiqueta="Vigencia" :valor="`${MESES_VIGENCIA_CUPON} meses desde la emisión`" />
      </dl>

      <TarjetaCupon
        encabezado="Así se verá cada cupón"
        :codigo="CODIGO_CUPON_EJEMPLO"
        :detalle="`1 pasaje · uso único · válido hasta el ${formatearFecha(vencimientoEjemplo)}`"
      />

      <details class="resumen__condiciones">
        <summary>Ver condiciones del cupón</summary>
        <ul>
          <li v-for="condicion in CONDICIONES_CUPON" :key="condicion">{{ condicion }}</li>
        </ul>
      </details>
    </template>

    <template v-else>
      <AlertaAviso tono="advertencia" titulo="Tarifa sin derecho a reembolso">
        Tu pack no incluye reembolso: puedes cancelar la reserva, pero no se emitirá ningún cupón.
      </AlertaAviso>

      <dl class="resumen__datos">
        <FilaDato etiqueta="Tarifa" :valor="`${pack.nombre} · sin derecho a reembolso`" />
        <FilaDato etiqueta="Cupones a emitir" :valor="pluralizar(0, 'cupón', 'cupones')" />
      </dl>
    </template>
  </TarjetaSeccion>
</template>

<style scoped>
.resumen__datos {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
}

.resumen__condiciones summary {
  width: fit-content;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
  color: var(--color-primario);
  cursor: pointer;
}

.resumen__condiciones ul {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 12px 0 0;
  padding-left: 20px;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-texto);
}
</style>
