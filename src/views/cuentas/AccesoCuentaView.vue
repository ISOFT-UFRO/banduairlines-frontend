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
  --azul: var(--color-primary);
  display: grid;
  justify-items: center;
  align-items: start;
  min-height: 100dvh;
  padding: clamp(32px, 9vh, 94px) 16px;
  background: var(--color-bg-muted);
  color: var(--color-text-primary);
  text-align: left;
  font-family: var(--font-family-base);
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
  letter-spacing: var(--letter-spacing-normal);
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
  background: var(--color-bg-surface);
}

strong {
  color: var(--azul);
  font-size: var(--font-size-xs);
}

h1,
p {
  margin: 0;
}

h1 {
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
  font-weight: var(--font-weight-bold);
  font-size: clamp(26px, 6vw, 34px);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
}

button {
  width: 100%;
  min-height: 48px;
  border: 1px solid var(--azul);
  border-radius: 10px;
  background: var(--azul);
  color: var(--color-text-inverse);
  font: inherit;
  cursor: pointer;
}

button:hover {
  background: var(--color-primary-hover);
}

:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 3px;
}
</style>
