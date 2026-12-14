<script setup lang="ts">
import { ref } from 'vue'
import { buscarReserva, type ReservaCheckin } from '../services/reservasService'

const emit = defineEmits<{ (e: 'encontrada', reserva: ReservaCheckin): void }>()

const MENSAJE_INVALIDO = 'Formulario invalido... Asegurate de haber puesto bien tus datos'
const MENSAJE_SERVIDOR = 'No pudimos conectar con el servidor. Intenta nuevamente más tarde.'

const correo = ref('')
const codigo = ref('')
const error = ref<string | null>(null)
const cargando = ref(false)

const REGEX_APELLIDOS = /^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/

const REGEX_CODIGO = /^[A-Z0-9]{6}$/ //Codigo de reserva

function esValido(correoLimpio: string, codigoLimpio: string): boolean {
  return REGEX_APELLIDOS.test(correoLimpio) && REGEX_CODIGO.test(codigoLimpio)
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
    <h1 class="titulo">Check In</h1>
    <p class="descripcion">
      Ingresa los datos de tu reserva
    </p>

    <div v-if="error" class="alerta" role="alert">{{ error }}</div>

    <div class="campos">
      <label class="campo">
        <span class="campo-label">PNR</span>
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
      <label class="campo">
        <span class="campo-label">Apellidos</span>
        <input
            v-model="correo"
            type="email"
            autocomplete="email"
            placeholder="Rojas Rojas"
            :disabled="cargando"
        />
      </label>
    </div>

    <button type="submit" class="boton" :disabled="cargando">
      {{ cargando ? 'Buscando...' : 'Confirmar' }}
    </button>
  </form>
</template>

<style scoped>
.tarjeta {
  --azul-oscuro: #0b2559;
  --azul: #005ae0;
  --azul-hover: #0049b8;
  --rojo: #c62828;
  --gris-linea: #e3e3e3;

  box-sizing: border-box;
  width: 100%;
  max-width: 636px;
  padding: 34px 34px 36px;
  background: #fff;
  border-radius: 12px;
  text-align: left;
  font-family: Inter, system-ui, 'Segoe UI', Roboto, sans-serif;
  line-height: 1.3;
  letter-spacing: normal;
  color: #1a1a1a;
}

.etiqueta {
  margin: 0 0 14px;
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.2px;
  color: var(--azul);
}

.titulo {
  margin: 0 0 18px;
  font-size: 24px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.3px;
  color: var(--azul-oscuro);
}

.descripcion {
  margin: 0 0 14px;
  font-size: 11px;
  line-height: 1.3;
  color: #1a1a1a;
}

.alerta {
  margin: 0 0 14px;
  padding: 11px 12px;
  border: 1px solid var(--rojo);
  border-radius: 6px;
  font-size: 11px;
  line-height: 1.3;
  color: var(--rojo);
}

.campo {
  display: block;
  margin-bottom: 20px;
}

.campo-label {
  display: block;
  margin-bottom: 6px;
  font-size: 8px;
  font-weight: 700;
  color: var(--azul-oscuro);
}

.campo input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px 7px;
  border: none;
  border-bottom: 1px solid var(--gris-linea);
  border-radius: 0;
  background: transparent;
  font: inherit;
  font-size: 13px;
  color: #1a1a1a;
  outline: none;
}

.campo input::placeholder {
  color: #a8a8a8;
}

.campo input:focus {
  border-bottom-color: var(--azul);
}

.mayusculas {
  text-transform: uppercase;
}

.boton {
  width: 20%;
  margin-top: 2px;
  margin-left: auto;
  padding: 8px;
  border: none;
  border-radius: 6px;
  background: var(--azul);
  font: inherit;
  font-size: 12px;
  color: #fff;
  cursor: pointer;
  transition: background 0.15s;
  display: block;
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
.campos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
</style>
