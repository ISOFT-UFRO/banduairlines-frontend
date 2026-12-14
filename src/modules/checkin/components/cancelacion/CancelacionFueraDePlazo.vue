<script setup lang="ts">
import { computed } from 'vue'
import { MOTIVO_PRESENCIAL, NOMBRE_AEROLINEA } from '../../constants/cancelacion'
import type { DestinoNavegacion } from '../../types/navegacion'
import type { Reserva } from '../../types/reserva'
import { minutosParaSalida, primerTramo } from '../../utils/cancelacion'
import { esMismoDia, formatearDuracion, formatearHora, formatearSalida } from '../../utils/fechas'
import AvisoResultado from '../base/AvisoResultado.vue'
import BotonAccion from '../base/BotonAccion.vue'
import FilaDato from '../base/FilaDato.vue'
import InsigniaEstado from '../base/InsigniaEstado.vue'
import TarjetaSeccion from '../base/TarjetaSeccion.vue'

const props = defineProps<{
  reserva: Reserva
  ahora: Date
}>()

const emit = defineEmits<{
  navegar: [destino: DestinoNavegacion]
}>()

const tramo = computed(() => primerTramo(props.reserva))
const minutos = computed(() => minutosParaSalida(props.reserva, props.ahora))
const yaSalio = computed(() => minutos.value <= 0)

const cuandoSale = computed(() => {
  const hora = formatearHora(tramo.value.salida)
  return esMismoDia(tramo.value.salida, props.ahora)
    ? `hoy a las ${hora}`
    : `el ${formatearSalida(tramo.value.salida).toLowerCase().replace(' · ', ' a las ')}`
})

const descripcion = computed(() => {
  const mostrador = `acércate al mostrador de ${NOMBRE_AEROLINEA} en el aeropuerto de ${tramo.value.origen.ciudad}.`
  if (yaSalio.value) return `Tu vuelo ${tramo.value.numeroVuelo} ya salió. Para cualquier gestión, ${mostrador}`
  return `Tu vuelo ${tramo.value.numeroVuelo} sale ${cuandoSale.value} y faltan menos de 1 hora. Para cancelar, ${mostrador}`
})
</script>

<template>
  <div class="fuera-plazo">
    <AvisoResultado tono="advertencia" titulo="La cancelación online ya no está disponible">
      {{ descripcion }}
    </AvisoResultado>

    <div class="fuera-plazo__columnas">
      <TarjetaSeccion titulo="Tu vuelo">
        <dl class="fuera-plazo__datos">
          <FilaDato
            etiqueta="Vuelo"
            :valor="`${tramo.numeroVuelo} · ${tramo.origen.codigo} → ${tramo.destino.codigo}`"
          />
          <FilaDato etiqueta="Salida" :valor="formatearSalida(tramo.salida)" />
          <FilaDato etiqueta="Hora actual" :valor="formatearHora(ahora)" />
          <FilaDato etiqueta="Tiempo restante" class="fuera-plazo__restante">
            <InsigniaEstado tono="peligro">
              {{ yaSalio ? 'Ya salió' : formatearDuracion(minutos) }}
            </InsigniaEstado>
          </FilaDato>
        </dl>
      </TarjetaSeccion>

      <TarjetaSeccion titulo="¿Por qué debe hacerse en el aeropuerto?">
        <p class="fuera-plazo__motivo">{{ MOTIVO_PRESENCIAL }}</p>
      </TarjetaSeccion>
    </div>

    <div class="fuera-plazo__acciones">
      <BotonAccion @click="emit('navegar', 'itinerario')">Ver itinerario</BotonAccion>
      <BotonAccion variante="primario" @click="emit('navegar', 'detalle-reserva')">Volver a la reserva</BotonAccion>
    </div>
  </div>
</template>

<style scoped>
.fuera-plazo {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
}

.fuera-plazo__columnas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: var(--espacio-seccion);
}

.fuera-plazo__datos {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
}

.fuera-plazo__restante :deep(dt) {
  font-weight: 600;
  color: var(--color-texto);
}

.fuera-plazo__motivo {
  margin: 0;
  color: var(--color-texto-secundario);
}

.fuera-plazo__acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

@media (max-width: 960px) {
  .fuera-plazo__columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
