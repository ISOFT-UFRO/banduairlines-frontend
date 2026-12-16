<script setup lang="ts">
import { computed } from 'vue'
import { PORCENTAJE_DESCUENTO_CUPON } from '../../../constants/checkin/cancelacion'
import type { Reserva } from '../../../types/checkin/reserva'
import { pluralizar, primerTramo, rutaDelViaje } from '../../../utils/checkin/cancelacion'
import { formatearFechaConDia } from '../../../utils/checkin/fechas'
import AlertaAviso from '../base/AlertaAviso.vue'
import BotonAccion from '../base/BotonAccion.vue'
import FilaDato from '../base/FilaDato.vue'
import ModalDialogo from '../base/ModalDialogo.vue'

const props = defineProps<{
  abierto: boolean
  reserva: Reserva
  cantidadCupones: number
  correoEnvio: string
  procesando: boolean
}>()

const emit = defineEmits<{
  cerrar: []
  confirmar: []
}>()

const resumenViaje = computed(() =>
  [
    props.reserva.pnr,
    rutaDelViaje(props.reserva),
    formatearFechaConDia(primerTramo(props.reserva).salida),
    pluralizar(props.reserva.pasajeros.length, 'pasajero', 'pasajeros'),
    pluralizar(props.reserva.tramos.length, 'tramo', 'tramos'),
  ].join(' · '),
)

const motivoSinCupones = computed(() =>
  props.reserva.pack.permiteReembolso ? 'todos los pasajeros tienen check-in' : 'tu tarifa no lo incluye',
)
</script>

<template>
  <ModalDialogo
    :abierto="abierto"
    titulo="¿Cancelar definitivamente la reserva?"
    :bloqueado="procesando"
    @cerrar="emit('cerrar')"
  >
    <p class="modal-cancelacion__viaje">{{ resumenViaje }}</p>

    <dl class="modal-cancelacion__resumen">
      <template v-if="cantidadCupones > 0">
        <FilaDato etiqueta="Forma de reembolso" :valor="`Cupón de ${PORCENTAJE_DESCUENTO_CUPON}% (no dinero)`" />
        <FilaDato etiqueta="Descuento de cada cupón" :valor="`${PORCENTAJE_DESCUENTO_CUPON}% en 1 pasaje`" />
        <FilaDato etiqueta="Envío a" :valor="correoEnvio" />
      </template>
      <FilaDato v-else etiqueta="Forma de reembolso" :valor="`Sin reembolso (${motivoSinCupones})`" />
      <FilaDato
        class="modal-cancelacion__total"
        etiqueta="Cupones a emitir"
        destacada
        :valor="pluralizar(cantidadCupones, 'cupón', 'cupones')"
      />
    </dl>

    <AlertaAviso tono="peligro" titulo="Esta acción no se puede deshacer">
      Se liberarán los asientos y el equipaje de todos los pasajeros y la reserva quedará Cancelada.
      <template v-if="cantidadCupones > 0">El reembolso se entrega solo como cupón.</template>
    </AlertaAviso>

    <div class="modal-cancelacion__acciones">
      <BotonAccion :deshabilitado="procesando" @click="emit('cerrar')">No, volver</BotonAccion>
      <BotonAccion variante="peligro" :cargando="procesando" @click="emit('confirmar')">
        {{ procesando ? 'Cancelando…' : 'Sí, cancelar reserva' }}
      </BotonAccion>
    </div>
  </ModalDialogo>
</template>

<style scoped>
.modal-cancelacion__viaje {
  margin: -6px 0 0;
  color: var(--color-texto-secundario);
}

.modal-cancelacion__resumen {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 16px;
  border-radius: var(--radio-alerta);
  background: var(--color-fondo);
}

.modal-cancelacion__total {
  margin-top: 2px;
  padding-top: 10px;
  border-top: 1px solid var(--color-borde);
}

.modal-cancelacion__acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}
</style>
