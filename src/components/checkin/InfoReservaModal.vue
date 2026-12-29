<script setup lang="ts">
import { computed } from 'vue'
import type { EstadoCheckin, ReservaCheckin } from '../../services/checkin/reservasService'
import BotonAccion from './base/BotonAccion.vue'
import FilaDato from './base/FilaDato.vue'
import ModalDialogo from './base/ModalDialogo.vue'
import '../../styles/checkin.css'

// Ventana del check-in web (RF-06): se abre 48 h antes y se cierra 1 h antes de la salida.
const HORAS_APERTURA_CHECKIN = 48
const HORAS_CIERRE_CHECKIN = 1
const MS_POR_HORA = 3_600_000

const props = defineProps<{ reserva: ReservaCheckin | null }>()

const emit = defineEmits<{
  cerrar: []
  'ver-tarjetas': [reserva: ReservaCheckin]
}>()

const ESTADO_CHECKIN: Record<EstadoCheckin, string> = {
  DISPONIBLE: 'Pendiente',
  REALIZADO: 'Realizado',
  NO_DISPONIBLE: 'Aún no disponible',
}

const dosDigitos = (n: number) => String(n).padStart(2, '0')

function formatear(fecha: Date): string {
  const dia = `${dosDigitos(fecha.getDate())}/${dosDigitos(fecha.getMonth() + 1)}/${fecha.getFullYear()}`
  return `${dia} · ${dosDigitos(fecha.getHours())}:${dosDigitos(fecha.getMinutes())}`
}

// fecha_salida (yyyy-MM-dd) y hora_salida (HH:mm) vienen en la hora local del vuelo.
const salida = computed(() => {
  if (!props.reserva) return null
  const fecha = new Date(`${props.reserva.fecha_salida}T${props.reserva.hora_salida.slice(0, 5)}`)
  return Number.isNaN(fecha.getTime()) ? null : fecha
})

const ventanaCheckin = computed(() => {
  if (!salida.value) return null
  const ms = salida.value.getTime()
  return {
    apertura: formatear(new Date(ms - HORAS_APERTURA_CHECKIN * MS_POR_HORA)),
    cierre: formatear(new Date(ms - HORAS_CIERRE_CHECKIN * MS_POR_HORA)),
  }
})

function verTarjetas() {
  if (props.reserva) emit('ver-tarjetas', props.reserva)
}
</script>

<template>
  <ModalDialogo
    class="checkin-modulo"
    :abierto="reserva !== null"
    :titulo="reserva ? `Reserva ${reserva.codigo_pnr}` : 'Información de la reserva'"
    @cerrar="emit('cerrar')"
  >
    <template v-if="reserva">
      <dl class="info-reserva__datos">
        <FilaDato etiqueta="Destino" :valor="reserva.pais_destino" />
        <FilaDato etiqueta="Salida" :valor="salida ? formatear(salida) : `${reserva.fecha_salida} ${reserva.hora_salida}`" />
        <FilaDato etiqueta="Titular" :valor="`${reserva.nombres} ${reserva.apellidos}`" />
        <FilaDato etiqueta="Correo de contacto" :valor="reserva.correo" />
        <FilaDato etiqueta="Check-in" :valor="ESTADO_CHECKIN[reserva.check_in] ?? ESTADO_CHECKIN.NO_DISPONIBLE" destacada />
      </dl>

      <section v-if="ventanaCheckin" class="info-reserva__ventana">
        <h3 class="info-reserva__subtitulo">Ventana de check-in web</h3>
        <p>
          Se habilita el <strong>{{ ventanaCheckin.apertura }}</strong> (48 h antes) y cierra el
          <strong>{{ ventanaCheckin.cierre }}</strong> (1 h antes de la salida).
        </p>
        <p>Las tarjetas de embarque se generan al completar el check-in.</p>
      </section>

      <div class="info-reserva__acciones">
        <BotonAccion v-if="reserva.check_in === 'REALIZADO'" variante="contorno" @click="verTarjetas">
          Ver tarjetas de embarque
        </BotonAccion>
        <BotonAccion variante="primario" @click="emit('cerrar')">Cerrar</BotonAccion>
      </div>
    </template>
  </ModalDialogo>
</template>

<style scoped>
.info-reserva__datos {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
}

.info-reserva__ventana {
  padding: 14px 16px;
  border-left: 3px solid var(--color-primario);
  border-radius: var(--radio-alerta);
  background: var(--color-info-suave);
}

.info-reserva__ventana p {
  margin: 0;
  color: var(--color-texto-secundario);
}

.info-reserva__ventana p + p {
  margin-top: 6px;
}

.info-reserva__subtitulo {
  margin: 0 0 6px;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-navy);
}

.info-reserva__acciones {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 12px;
}
</style>
