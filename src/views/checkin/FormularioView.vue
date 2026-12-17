<script setup lang="ts">
import { useRouter } from 'vue-router'
import BuscarReservaForm from '../../components/checkin/BuscarReservaForm.vue'
import { guardarReserva } from '../../services/checkin/reservaGuardada'
import type { ReservaCheckin } from '../../services/checkin/reservasService'
import '../../styles/checkin.css'

const router = useRouter()

function onEncontrada(reserva: ReservaCheckin) {
  guardarReserva(reserva)
  router.push({ name: 'checkin-reservas' })
}
</script>

<template>
  <main class="pagina">
    <BuscarReservaForm @encontrada="onEncontrada" />
  </main>
</template>

<style scoped>
.pagina {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 100svh;
  padding: 32px 16px;
  background: #d9d9d9;
}
</style>
