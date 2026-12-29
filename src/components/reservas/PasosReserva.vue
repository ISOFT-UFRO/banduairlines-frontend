<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useReservaStore } from '../../composables/reservas/reserva'
import { hrefPaso, rutas, type Paso } from '../../composables/reservas/navegacion'
import { formatearCuentaRegresiva } from '../../utils/reservas/formato'

/** `actual`: 1 a 4; 0 = todavía no se parte (pantalla "Revisa tu vuelo"). */
const props = defineProps<{ actual: number }>()

const reserva = useReservaStore()
const router = useRouter()

const pasos: { numero: number; texto: string; paso: Paso }[] = [
  { numero: 1, texto: 'Pasajeros', paso: 'pasajeros' },
  { numero: 2, texto: 'Asientos', paso: 'asientos' },
  { numero: 3, texto: 'Equipaje', paso: 'equipaje' },
  { numero: 4, texto: 'Resumen', paso: 'resumen' },
]

const ahora = ref(Date.now())
let temporizador: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  temporizador = setInterval(() => (ahora.value = Date.now()), 1000)
})
onBeforeUnmount(() => clearInterval(temporizador))

const segundosRestantes = computed(() =>
  reserva.expiraEn === null ? 0 : Math.max(0, (reserva.expiraEn - ahora.value) / 1000),
)
const expirado = computed(() => reserva.expiraEn !== null && segundosRestantes.value <= 0)

function estadoDe(numero: number): 'completado' | 'actual' | 'pendiente' {
  if (numero < props.actual) return 'completado'
  return numero === props.actual ? 'actual' : 'pendiente'
}

async function buscarOtroVuelo() {
  // Primero se sale del flujo: sin reserva, el flujo se redirige solo a "Revisa tu vuelo" y anularía la salida.
  await router.push(rutas.inicio)
  reserva.reiniciar()
}
</script>

<template>
  <div class="barra-pasos">
    <ol class="pasos">
      <li v-for="paso in pasos" :key="paso.numero" class="paso" :class="estadoDe(paso.numero)">
        <component
          :is="estadoDe(paso.numero) === 'completado' ? 'a' : 'span'"
          v-bind="estadoDe(paso.numero) === 'completado' ? { href: hrefPaso(paso.paso) } : {}"
          class="paso-contenido"
          :aria-current="estadoDe(paso.numero) === 'actual' ? 'step' : undefined"
        >
          <span class="circulo" aria-hidden="true">{{
            estadoDe(paso.numero) === 'completado' ? '✓' : paso.numero
          }}</span>
          <span class="texto">{{ paso.texto }}</span>
        </component>
      </li>
    </ol>

    <p v-if="reserva.expiraEn !== null" class="contador" role="timer">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.4" />
        <path d="M8 4.5V8l2.2 1.6" fill="none" stroke="currentColor" stroke-width="1.4" />
      </svg>
      Tu selección se mantiene por
      <strong>{{ formatearCuentaRegresiva(segundosRestantes) }}</strong>
    </p>
  </div>

  <div v-if="expirado" class="superposicion" role="alertdialog" aria-modal="true" aria-labelledby="titulo-expirado">
    <div class="dialogo">
      <h2 id="titulo-expirado">Tu selección expiró</h2>
      <p>Liberamos los asientos que tenías retenidos. Puedes buscar el vuelo otra vez.</p>
      <button type="button" class="boton-azul" @click="buscarOtroVuelo">Buscar vuelos</button>
    </div>
  </div>
</template>

<style scoped>
.barra-pasos {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  background: var(--color-bg-surface);
  border-radius: 14px;
  padding: 0.7rem 1.25rem;
}

.pasos {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.paso {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.paso:not(:last-child)::after {
  content: '';
  width: 36px;
  height: 1.5px;
  background: var(--color-border-strong);
}

.paso.completado:not(:last-child)::after,
.paso.actual:not(:last-child)::after {
  background: var(--bandu-azul);
}

.paso-contenido {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  color: inherit;
  text-decoration: none;
}

.circulo {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 1.5px solid var(--color-text-muted);
  font-size: var(--font-size-xs);
}

.completado .circulo {
  background: var(--bandu-verde-suave);
  border-color: var(--bandu-verde-suave);
  color: var(--bandu-verde-texto);
}

.actual .circulo {
  background: var(--bandu-azul);
  border-color: var(--bandu-azul);
  color: var(--color-text-inverse);
}

.actual .texto {
  color: var(--bandu-azul);
  font-weight: var(--font-weight-semibold);
}

.contador {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin: 0;
  padding: 0.3rem 0.8rem;
  border: 1.5px solid var(--bandu-azul);
  border-radius: 999px;
  color: var(--bandu-azul);
  font-size: var(--font-size-xs);
}

.superposicion {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  background: var(--color-bg-overlay);
  z-index: 50;
  padding: 1rem;
}

.dialogo {
  background: var(--color-bg-surface);
  border-radius: 18px;
  padding: 1.75rem;
  max-width: 400px;
  text-align: center;
  display: grid;
  gap: 0.75rem;
}

.dialogo h2,
.dialogo p {
  margin: 0;
}

@media (max-width: 640px) {
  .pasos,
  .paso {
    gap: 0.6rem;
  }
  .paso:not(:last-child)::after {
    width: 12px;
  }
  .texto {
    display: none;
  }
  .actual .texto {
    display: inline;
  }
}
</style>
