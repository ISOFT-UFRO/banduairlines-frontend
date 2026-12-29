<script setup lang="ts">
import { computed } from 'vue'
import { PORCENTAJE_DESCUENTO_CUPON } from '../../../constants/checkin/cancelacion'
import type { PasajeroReserva, Reserva } from '../../../types/checkin/reserva'
import { nombreCompleto, pluralizar, unirNombres } from '../../../utils/checkin/cancelacion'
import AlertaAviso from '../base/AlertaAviso.vue'
import BotonAccion from '../base/BotonAccion.vue'
import CasillaConfirmacion from '../base/CasillaConfirmacion.vue'
import InsigniaEstado from '../base/InsigniaEstado.vue'
import TarjetaSeccion from '../base/TarjetaSeccion.vue'


const props = defineProps<{
  reserva: Reserva
  pasajerosConCheckin: PasajeroReserva[]
  pasajerosConCupon: PasajeroReserva[]
}>()

const aceptaSinCupon = defineModel<boolean>('aceptaSinCupon', { required: true })

const emit = defineEmits<{
  continuar: []
  volver: []
}>()

const idsConCupon = computed(() => new Set(props.pasajerosConCupon.map((p) => p.idPasajero)))
const nombresConCheckin = computed(() => unirNombres(props.pasajerosConCheckin.map(nombreCompleto)))
const varios = computed(() => props.pasajerosConCheckin.length > 1)
</script>

<template>
  <div class="revision">
    <AlertaAviso
      tono="advertencia"
      :titulo="`${nombresConCheckin} ya ${varios ? 'hicieron' : 'hizo'} check-in`"
    >
      Puedes cancelar la reserva completa, pero los pasajeros con check-in confirmado no reciben cupón de
      reembolso.
    </AlertaAviso>

    <AlertaAviso v-if="!reserva.pack.permiteReembolso" tono="advertencia" titulo="Tarifa sin derecho a reembolso">
      Tu pack ({{ reserva.pack.nombre }}) no incluye reembolso: ningún pasajero recibirá cupón.
    </AlertaAviso>

    <div class="revision__columnas">
      <TarjetaSeccion titulo="Cupón por pasajero">
        <table class="tabla-pasajeros">
          <thead>
            <tr>
              <th scope="col">Pasajero</th>
              <th scope="col">Estado</th>
              <th scope="col" class="tabla-pasajeros__derecha">Reembolso</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="pasajero in reserva.pasajeros" :key="pasajero.idPasajero">
              <th scope="row" class="tabla-pasajeros__nombre">{{ nombreCompleto(pasajero) }}</th>
              <td>
                <InsigniaEstado :tono="pasajero.checkinRealizado ? 'info' : 'neutro'">
                  {{ pasajero.checkinRealizado ? 'Check-in realizado' : 'Sin check-in' }}
                </InsigniaEstado>
              </td>
              <td class="tabla-pasajeros__derecha">
                <InsigniaEstado v-if="idsConCupon.has(pasajero.idPasajero)" tono="exito">
                  Cupón {{ PORCENTAJE_DESCUENTO_CUPON }}%
                </InsigniaEstado>
                <span v-else class="tabla-pasajeros__sin-cupon">Sin cupón</span>
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colspan="2">Cupones a emitir</th>
              <td class="tabla-pasajeros__derecha tabla-pasajeros__total">
                {{ pluralizar(pasajerosConCupon.length, 'cupón', 'cupones') }}
              </td>
            </tr>
          </tfoot>
        </table>
      </TarjetaSeccion>

      <TarjetaSeccion titulo="Para continuar">
        <CasillaConfirmacion v-model="aceptaSinCupon">
          Entiendo que {{ nombresConCheckin }} no {{ varios ? 'recibirán' : 'recibirá' }} cupón de reembolso.
        </CasillaConfirmacion>
        <div class="revision__acciones">
          <BotonAccion variante="peligro" bloque :deshabilitado="!aceptaSinCupon" @click="emit('continuar')">
            Continuar con la cancelación
          </BotonAccion>
          <BotonAccion bloque @click="emit('volver')">Volver a la reserva</BotonAccion>
        </div>
      </TarjetaSeccion>
    </div>
  </div>
</template>

<style scoped>
.revision {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
}

.revision__columnas {
  display: grid;
  grid-template-columns: minmax(0, 776fr) minmax(0, 400fr);
  align-items: start;
  gap: var(--espacio-seccion);
}

.revision__acciones {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 4px;
}

.tabla-pasajeros {
  width: 100%;
  border-collapse: collapse;
}

.tabla-pasajeros th,
.tabla-pasajeros td {
  padding: 12px 0;
  border-bottom: 1px solid var(--color-borde);
  font-weight: var(--font-weight-regular);
  text-align: left;
  vertical-align: middle;
}

.tabla-pasajeros thead th {
  padding-top: 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  line-height: var(--line-height-normal);
  color: var(--color-texto-secundario);
}

.tabla-pasajeros tfoot th,
.tabla-pasajeros tfoot td {
  padding-bottom: 0;
  border-bottom: 0;
}

.tabla-pasajeros tfoot th,
.tabla-pasajeros .tabla-pasajeros__nombre {
  font-weight: var(--font-weight-semibold);
  color: var(--color-texto);
}

.tabla-pasajeros .tabla-pasajeros__derecha {
  text-align: right;
}

.tabla-pasajeros__sin-cupon {
  font-weight: var(--font-weight-medium);
  color: var(--color-peligro);
}

.tabla-pasajeros .tabla-pasajeros__total {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  white-space: nowrap;
  color: var(--color-exito);
}

@media (max-width: 960px) {
  .revision__columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
