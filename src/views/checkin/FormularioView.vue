<script setup lang="ts">
import { useRouter } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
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
  <div class="checkin-marco">
    <NavbarGlobal />
    <main class="pagina">
      <BuscarReservaForm @encontrada="onEncontrada" />
    </main>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.checkin-marco {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: var(--color-bg-muted);
}

.pagina {
  box-sizing: border-box;
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 32px 16px;
  background: var(--color-bg-muted);
}
</style>
