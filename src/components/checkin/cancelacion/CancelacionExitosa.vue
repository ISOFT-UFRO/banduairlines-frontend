<script setup lang="ts">
import { computed } from 'vue'
import { PASOS_USO_CUPON } from '../../../constants/checkin/cancelacion'
import type { ResultadoCancelacion } from '../../../types/checkin/cancelacion'
import type { DestinoNavegacion } from '../../../types/checkin/navegacion'
import type { Reserva } from '../../../types/checkin/reserva'
import { pluralizar } from '../../../utils/checkin/cancelacion'
import { formatearFecha, formatearFechaConDia, formatearHora } from '../../../utils/checkin/fechas'
import AvisoResultado from '../base/AvisoResultado.vue'
import BotonAccion from '../base/BotonAccion.vue'
import InsigniaEstado from '../base/InsigniaEstado.vue'
import TarjetaSeccion from '../base/TarjetaSeccion.vue'
import TarjetaCupon from './TarjetaCupon.vue'

const props = defineProps<{
  resultado: ResultadoCancelacion
  reserva: Reserva
  esVisitante: boolean
}>()

const emit = defineEmits<{
  navegar: [destino: DestinoNavegacion]
  descargar: []
}>()

const cantidad = computed(() => props.resultado.cupones.length)
const porcentaje = computed(() => props.resultado.cupones[0]?.porcentajeDescuento ?? 0)

const textoInsignia = computed(() => {
  if (cantidad.value > 0) {
    return `Reembolso entregado: ${pluralizar(cantidad.value, 'cupón', 'cupones')} de ${porcentaje.value}%`
  }
  return 'Sin reembolso: no se emitieron cupones'
})

const textoAsientos = computed(() => {
  const tramos = props.reserva.tramos.length
  if (tramos === 1) return 'Asientos liberados en el tramo'
  if (tramos === 2) return 'Asientos liberados en ambos tramos'
  return `Asientos liberados en los ${tramos} tramos`
})

const fechaCancelacion = computed(
  () =>
    `${formatearFechaConDia(props.resultado.canceladaEn)} a las ${formatearHora(props.resultado.canceladaEn)}`,
)
</script>

<template>
  <div class="exitosa">
    <AvisoResultado tono="exito" titulo="Tu reserva fue cancelada">
      Reserva {{ resultado.pnr }} · cancelada el {{ fechaCancelacion }}
      <template #insignia>
        <InsigniaEstado :tono="cantidad > 0 ? 'exito' : 'neutro'">{{ textoInsignia }}</InsigniaEstado>
      </template>
    </AvisoResultado>

    <div class="exitosa__columnas" :class="{ 'exitosa__columnas--simple': cantidad === 0 }">
      <TarjetaSeccion v-if="cantidad > 0" titulo="Tus cupones" class="exitosa__cupones">
        <TarjetaCupon
          v-for="cupon in resultado.cupones"
          :key="cupon.codigo"
          :codigo="cupon.codigo"
          :encabezado="cupon.nombrePasajero"
          :porcentaje="cupon.porcentajeDescuento"
          :detalle="`${cupon.porcentajeDescuento}% en 1 pasaje · uso único · válido hasta el ${formatearFecha(cupon.validoHasta)}`"
          copiable
        />
      </TarjetaSeccion>

      <div class="exitosa__lateral">
        <TarjetaSeccion titulo="Qué pasó con tu reserva">
          <ul class="exitosa__hechos">
            <li>Estado de la reserva: Cancelada</li>
            <li>{{ textoAsientos }}</li>
            <li>Capacidad de equipaje liberada</li>
            <li v-if="cantidad > 0">Te enviaremos los cupones a {{ reserva.correoContacto }}</li>
          </ul>
        </TarjetaSeccion>

        <TarjetaSeccion v-if="cantidad > 0" titulo="Cómo usar tu cupón" class="no-imprimir">
          <ol class="exitosa__pasos">
            <li v-for="paso in PASOS_USO_CUPON" :key="paso">{{ paso }}</li>
          </ol>
        </TarjetaSeccion>
      </div>
    </div>

    <div class="exitosa__acciones no-imprimir">
      <BotonAccion v-if="cantidad > 0" variante="contorno" @click="emit('descargar')">
        Descargar cupones (PDF)
      </BotonAccion>
      <BotonAccion variante="primario" @click="emit('navegar', 'reservar-vuelos')">
        Reservar un nuevo vuelo
      </BotonAccion>
      <BotonAccion @click="emit('navegar', esVisitante ? 'inicio' : 'mis-reservas')">
        {{ esVisitante ? 'Ir al inicio' : 'Volver a mis reservas' }}
      </BotonAccion>
    </div>
  </div>
</template>

<style scoped>
.exitosa {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
}

.exitosa__columnas {
  display: grid;
  grid-template-columns: minmax(0, 776fr) minmax(0, 400fr);
  align-items: start;
  gap: var(--espacio-seccion);
}

.exitosa__columnas--simple {
  grid-template-columns: minmax(0, 400px);
}

.exitosa__lateral {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
}

.exitosa__hechos {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.exitosa__hechos li {
  display: flex;
  gap: 10px;
}

.exitosa__hechos li::before {
  content: '';
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--color-exito);
}

.exitosa__pasos {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding-left: 20px;
}

.exitosa__acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 960px) {
  .exitosa__columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media print {
  .no-imprimir {
    display: none;
  }

  .exitosa__columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
