<script setup lang="ts">
import type { IntentoFallido } from '../../../types/checkin/cancelacion'
import type { DestinoNavegacion } from '../../../types/checkin/navegacion'
import { formatearFechaHora } from '../../../utils/checkin/fechas'
import AvisoResultado from '../base/AvisoResultado.vue'
import BotonAccion from '../base/BotonAccion.vue'
import FilaDato from '../base/FilaDato.vue'
import InsigniaEstado from '../base/InsigniaEstado.vue'
import TarjetaSeccion from '../base/TarjetaSeccion.vue'


defineProps<{
  pnr: string
  intento: IntentoFallido
  reintentando: boolean
}>()

const emit = defineEmits<{
  reintentar: []
  navegar: [destino: DestinoNavegacion]
}>()
</script>

<template>
  <div class="error-emision">
    <AvisoResultado tono="peligro" titulo="No pudimos generar tus cupones">
      Tu reserva sigue vigente y no se realizó ningún cambio: tus asientos y tu equipaje se mantienen. Puedes
      intentarlo nuevamente en unos minutos.
      <template #insignia>
        <InsigniaEstado>Estado de la reserva: Confirmada (sin cambios)</InsigniaEstado>
      </template>
    </AvisoResultado>

    <TarjetaSeccion titulo="Detalle del intento" class="error-emision__detalle">
      <dl class="error-emision__datos">
        <FilaDato etiqueta="Reserva" :valor="pnr" />
        <FilaDato etiqueta="Intento" :valor="formatearFechaHora(intento.intentoEn)" />
        <FilaDato etiqueta="Cupones solicitados" :valor="String(intento.cuponesSolicitados)" />
        <FilaDato etiqueta="Motivo" :valor="intento.motivo" />
      </dl>
      <div class="error-emision__acciones">
        <BotonAccion variante="primario" :cargando="reintentando" @click="emit('reintentar')">
          {{ reintentando ? 'Reintentando…' : 'Reintentar cancelación' }}
        </BotonAccion>
        <BotonAccion :deshabilitado="reintentando" @click="emit('navegar', 'detalle-reserva')">
          Volver a la reserva
        </BotonAccion>
      </div>
    </TarjetaSeccion>
  </div>
</template>

<style scoped>
.error-emision {
  display: flex;
  flex-direction: column;
  gap: var(--espacio-seccion);
}

.error-emision__detalle {
  max-width: 620px;
}

.error-emision__datos {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 0;
}

.error-emision__acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 4px;
}
</style>
