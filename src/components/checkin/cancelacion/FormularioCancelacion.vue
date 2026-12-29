<script setup lang="ts">
import { useId } from 'vue'
import { OPCIONES_MOTIVO } from '../../../constants/checkin/cancelacion'
import type { MotivoCancelacion } from '../../../types/checkin/cancelacion'
import BotonAccion from '../base/BotonAccion.vue'
import CasillaConfirmacion from '../base/CasillaConfirmacion.vue'
import TarjetaSeccion from '../base/TarjetaSeccion.vue'

defineProps<{
  conCupones: boolean
  correoEnvio: string
}>()

const motivo = defineModel<MotivoCancelacion | null>('motivo', { required: true })
const aceptaCondiciones = defineModel<boolean>('aceptaCondiciones', { required: true })

const emit = defineEmits<{
  volver: []
  confirmar: []
}>()

const id = useId()
</script>

<template>
  <TarjetaSeccion :titulo="conCupones ? 'Envío de los cupones' : 'Confirma la cancelación'">
    <form class="formulario" novalidate @submit.prevent="emit('confirmar')">
      <p v-if="conCupones" class="formulario__envio">
        Enviaremos los cupones a <strong class="formulario__correo">{{ correoEnvio }}</strong>, el correo de
        contacto de la reserva. También los verás en pantalla al terminar.
      </p>

      <div class="campo-motivo">
        <label :for="`${id}-motivo`" class="campo-motivo__etiqueta">Motivo de la cancelación (opcional)</label>
        <select
          :id="`${id}-motivo`"
          v-model="motivo"
          class="campo-motivo__control"
          :class="{ 'campo-motivo__control--vacio': motivo === null }"
        >
          <option :value="null">Selecciona un motivo</option>
          <option v-for="opcion in OPCIONES_MOTIVO" :key="opcion.valor" :value="opcion.valor">
            {{ opcion.etiqueta }}
          </option>
        </select>
      </div>

      <CasillaConfirmacion v-model="aceptaCondiciones">
        <template v-if="conCupones">
          Entiendo que la cancelación es definitiva, aplica a toda la reserva, libera asientos y equipaje, y
          que el reembolso se entrega solo como cupón.
        </template>
        <template v-else>
          Entiendo que la cancelación es definitiva, aplica a toda la reserva, libera asientos y equipaje, y
          que no recibiré reembolso.
        </template>
      </CasillaConfirmacion>

      <div class="formulario__acciones">
        <BotonAccion @click="emit('volver')">Volver</BotonAccion>
        <BotonAccion tipo="submit" variante="peligro" :deshabilitado="!aceptaCondiciones">
          Confirmar cancelación
        </BotonAccion>
      </div>
    </form>
  </TarjetaSeccion>
</template>

<style scoped>
.formulario {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.campo-motivo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.campo-motivo__etiqueta {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-normal);
  color: var(--color-texto);
}

.campo-motivo__control {
  height: 46px;
  padding: 0 14px;
  border: 1px solid var(--color-borde);
  border-radius: var(--radio-control);
  background: var(--color-superficie);
  font: inherit;
  color: var(--color-texto);
}

.campo-motivo__control:focus-visible {
  border-color: var(--color-primario);
  outline-offset: 0;
}

.campo-motivo__control--vacio {
  color: var(--color-texto-tenue);
}

.campo-motivo__control option {
  color: var(--color-texto);
}

.formulario__envio {
  margin: 0;
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
  color: var(--color-texto);
}

.formulario__correo {
  font-weight: var(--font-weight-semibold);
  overflow-wrap: anywhere;
}

.formulario__acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 0;
}
</style>
