<script setup lang="ts">
import CampoAdministracion from './CampoAdministracion.vue'
import type { DatosEquipaje } from '../services/tarifas'
import line from '../assets/campo-resumen-equipaje.svg'

defineProps<{ baggage?: DatosEquipaje }>()
</script>

<template>
  <div v-if="baggage" class="admin-baggage-summary">
    <h2>Equipaje incluido</h2>
    <section class="admin-card admin-baggage-subcard">
      <h2>Equipaje de cabina</h2>
      <CampoAdministracion label="Incluido" :line-asset="line">
        <output>{{ baggage.incluyeEquipajeCabina ? 'Sí' : 'No' }}</output>
      </CampoAdministracion>
    </section>
    <section class="admin-card admin-baggage-subcard">
      <h2>Equipaje de bodega</h2>
      <CampoAdministracion label="Cantidad máxima" :line-asset="line"><output>{{ baggage.piezasBodegaIncluidas }}</output></CampoAdministracion>
    </section>
  </div>
</template>
