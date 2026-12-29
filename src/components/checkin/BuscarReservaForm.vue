A<script setup lang="ts">
import { ref } from 'vue'
import { buscarReserva, type ReservaCheckin } from '../../services/checkin/reservasService'

const emit = defineEmits<{ (e: 'encontrada', reserva: ReservaCheckin): void }>()

const MENSAJE_INVALIDO = 'Formulario invalido... Asegurate de haber puesto bien tus datos'
const MENSAJE_SERVIDOR = 'No pudimos conectar con el servidor. Intenta nuevamente más tarde.'

const correo = ref('')
const codigo = ref('')
const error = ref<string | null>(null)
const cargando = ref(false)

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const REGEX_CODIGO = /^[A-Z0-9]{6}$/ //Codigo de reserva

function esValido(correoLimpio: string, codigoLimpio: string): boolean {
  return REGEX_CORREO.test(correoLimpio) && REGEX_CODIGO.test(codigoLimpio)
}

async function confirmar() {
  const correoLimpio = correo.value.trim()
  const codigoLimpio = codigo.value.trim().toUpperCase()
  error.value = null

  if (!esValido(correoLimpio, codigoLimpio)) {
    error.value = MENSAJE_INVALIDO
    return
  }

  cargando.value = true
  try {
    const reserva = await buscarReserva({
      correo_electronico: correoLimpio,
      codigo_pnr: codigoLimpio,
    })
    if (reserva === null) {
      error.value = MENSAJE_INVALIDO
    } else {
      emit('encontrada', reserva)
    }
  } catch {
    error.value = MENSAJE_SERVIDOR
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <form class="tarjeta" novalidate @submit.prevent="confirmar">
    <p class="etiqueta">BANDUAIRLINES · CHECK IN</p>
    <h1 class="titulo">Buscar reserva</h1>
    <p class="descripcion">
      Ingresa los datos solicitados para encontrar la reserva asociada a tu usuario.
    </p>

    <div v-if="error" class="alerta" role="alert">{{ error }}</div>

    <label class="campo-busqueda">
      <span class="campo-label">Correo</span>
      <input
        v-model="correo"
        type="email"
        autocomplete="email"
        placeholder="correo@ejemplo.cl"
        :disabled="cargando"
      />
    </label>

    <label class="campo-busqueda">
      <span class="campo-label">Código de reserva</span>
      <input
        v-model="codigo"
        type="text"
        maxlength="6"
        autocomplete="off"
        placeholder="ABC123"
        class="mayusculas"
        :disabled="cargando"
      />
    </label>

    <button type="submit" class="boton" :disabled="cargando">
      {{ cargando ? 'Buscando...' : 'Confirmar' }}
    </button>
  </form>
</template>

<style scoped>
.tarjeta {
  --azul-oscuro: var(--color-text-primary);
  --azul: var(--color-primary);
  --azul-hover: var(--color-primary-hover);
  --rojo: var(--color-danger);
  --gris-linea: var(--color-border);

  box-sizing: border-box;
  width: 100%;
  max-width: 336px;
  padding: 34px 34px 36px;
  background: var(--color-bg-surface);
  border-radius: 12px;
  text-align: left;
  font-family: var(--font-family-base);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-text-primary);
}

.etiqueta {
  margin: 0 0 14px;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--azul);
}

.titulo {
  margin: 0 0 18px;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--azul-oscuro);
}

.descripcion {
  margin: 0 0 14px;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-text-primary);
}

.alerta {
  margin: 0 0 14px;
  padding: 11px 12px;
  border: 1px solid var(--rojo);
  border-radius: 6px;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--rojo);
}

.campo-busqueda {
  display: block;
  margin-bottom: 20px;
}

.campo-label {
  display: block;
  margin-bottom: 6px;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  color: var(--azul-oscuro);
}

.campo-busqueda input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px 7px;
  border: none;
  border-bottom: 1px solid var(--gris-linea);
  border-radius: 0;
  background: transparent;
  font: inherit;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  outline: none;
}

.campo-busqueda input::placeholder {
  color: var(--color-text-placeholder);
}

.campo-busqueda input:focus {
  border-bottom-color: var(--azul);
}

.mayusculas {
  text-transform: uppercase;
}

.boton {
  width: 100%;
  margin-top: 2px;
  padding: 8px;
  border: none;
  border-radius: 6px;
  background: var(--azul);
  font: inherit;
  font-size: var(--font-size-xs);
  color: var(--color-text-inverse);
  cursor: pointer;
  transition: background 0.15s;
}

.boton:hover:not(:disabled) {
  background: var(--azul-hover);
}

.boton:disabled {
  opacity: 0.7;
  cursor: default;
}

.boton:focus-visible {
  outline: 2px solid var(--azul);
  outline-offset: 2px;
}
</style>
