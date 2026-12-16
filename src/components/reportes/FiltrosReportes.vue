<script setup lang="ts">
import { computed, ref } from 'vue';
import { fechaLocal, semana } from '../../utils/reportes/fechas';
import type { FiltroReportesParams } from '../../types/reportes/reportes.types.ts';
defineProps<{ loading: boolean }>();
const emit = defineEmits<{ apply: [filtros: FiltroReportesParams] }>();
const fecha = ref(fechaLocal(new Date()));
const rango = computed(() => semana(fecha.value));
const ruta = ref(''); const origen = ref(''); const destino = ref(''); const pack = ref('');
const reserva = ref(''); const pago = ref(''); const pasajero = ref(''); const clase = ref('');
function aplicar() {
  if (!fecha.value) return;
  emit('apply', { ...rango.value, agrupacion: 'SEMANAL', ...(ruta.value !== '' ? { rutaId: Number(ruta.value) } : {}), ...(pack.value !== '' ? { packTarifarioId: Number(pack.value) } : {}), origenIata: origen.value.trim().toUpperCase(), destinoIata: destino.value.trim().toUpperCase(), estadoReserva: reserva.value, estadoPago: pago.value, tipoPasajero: pasajero.value, claseCabina: clase.value });
}
function limpiar() { fecha.value = fechaLocal(new Date()); ruta.value = origen.value = destino.value = pack.value = reserva.value = pago.value = pasajero.value = clase.value = ''; aplicar(); }
function mover(n: number) { const d = new Date(`${fecha.value}T12:00:00`); d.setDate(d.getDate()+n*7); fecha.value = fechaLocal(d); }
</script>
<template>
<section class="panel"><h2>Filtros comerciales</h2><form @submit.prevent="aplicar">
<fieldset :disabled="loading"><div class="grid">
<label>Semana de referencia<input v-model="fecha" type="date" required></label>
<label>ID de ruta<input v-model="ruta" type="number" min="1" placeholder="Todas"></label>
<label>Origen IATA<input v-model="origen" pattern="[A-Za-z]{3}" maxlength="3" placeholder="Todos"></label>
<label>Destino IATA<input v-model="destino" pattern="[A-Za-z]{3}" maxlength="3" placeholder="Todos"></label>
<label>Estado de reserva<select v-model="reserva"><option value="">Todos</option><option>PENDIENTE_PAGO</option><option>CONFIRMADA</option><option>CANCELADA</option></select></label>
<label>Estado de pago<select v-model="pago"><option value="">Todos</option><option>PENDIENTE</option><option>PAGADO</option><option>RECHAZADO</option></select></label>
<label>Tipo de pasajero<select v-model="pasajero"><option value="">Todos</option><option>ADULTO</option><option>NINO</option><option>BEBE</option></select></label>
<label>ID de pack tarifario<input v-model="pack" type="number" min="1" placeholder="Todos"></label>
<label>Clase de cabina<select v-model="clase"><option value="">Todas</option><option>ECONOMY</option><option>PREMIUM_ECONOMY</option><option>BUSINESS</option></select></label>
</div><div class="actions"><button type="button" :disabled="!fecha" @click="mover(-1)">← Semana anterior</button><strong v-if="fecha">{{ rango.fechaInicio }} al {{ rango.fechaFin }}</strong><button type="button" :disabled="!fecha" @click="mover(1)">Semana siguiente →</button></div><div class="actions"><button type="button" @click="limpiar">Limpiar filtros</button><button class="primary" type="submit">Aplicar filtros</button></div></fieldset></form></section>
</template>
<style scoped>
fieldset{border:0;padding:0;margin:0;min-width:0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px}label{display:grid;gap:6px;font-size:14px;font-weight:600}input,select{box-sizing:border-box;width:100%;padding:10px;border:1px solid #cbd5e1;border-radius:7px;background:white;color:#172033;font:inherit}.actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:12px;margin-top:18px}
</style>
