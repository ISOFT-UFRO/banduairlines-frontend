<script setup lang="ts">
import { usarNavegacionCuentas } from '../../services/cuentas/navegacionCuentas'

const navegarCuentas = usarNavegacionCuentas()

const props = defineProps<{
  titulo: string
  mensaje: string
  accion: string
  destino: string
}>()

function continuar() {
  navegarCuentas(props.destino)
}
</script>

<template>
  <main class="acceso-cuenta">
    <section aria-labelledby="titulo-acceso-cuenta">
      <strong>BANDUAIRLINES</strong>
      <h1 id="titulo-acceso-cuenta">{{ titulo }}</h1>
      <p role="status">{{ mensaje }}</p>
      <button type="button" @click="continuar">{{ accion }}</button>
    </section>
  </main>
</template>

<style scoped>
.acceso-cuenta {
  --azul: #005be7;
  display: grid;
  justify-items: center;
  align-items: start;
  min-height: 100dvh;
  padding: clamp(32px, 9vh, 94px) 16px;
  background: #d9d9d9;
  color: #151515;
  text-align: left;
  font: 16px/1.35 Inter, 'Segoe UI', sans-serif;
  letter-spacing: normal;
}

.acceso-cuenta,
.acceso-cuenta * {
  box-sizing: border-box;
}

section {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: min(560px, 100%);
  min-width: 0;
  padding: clamp(22px, 6vw, 48px);
  border-radius: 16px;
  background: #fff;
}

strong {
  color: var(--azul);
  font-size: 12px;
}

h1,
p {
  margin: 0;
}

h1 {
  color: #00245b;
  font: 700 clamp(26px, 6vw, 34px)/1.2 Inter, 'Segoe UI', sans-serif;
  letter-spacing: normal;
}

button {
  width: 100%;
  min-height: 48px;
  border: 1px solid var(--azul);
  border-radius: 10px;
  background: var(--azul);
  color: #fff;
  font: inherit;
  cursor: pointer;
}

button:hover {
  background: #00378a;
}

:focus-visible {
  outline: 2px solid #00378a;
  outline-offset: 3px;
}
</style>
