<script setup lang="ts">
import { ref } from 'vue'
import type { SolicitudInicioSesion } from '../../services/cuentas/inicioSesionService'

const props = defineProps<{ enviando: boolean; errorServidor: string }>()
const emit = defineEmits<{
  acceder: [datos: SolicitudInicioSesion]
  editar: []
  crearCuenta: []
  recuperarContrasena: []
}>()

const correo = ref('')
const contrasena = ref('')
const errorCorreo = ref('')
const errorClave = ref('')

function enviar() {
  if (props.enviando) return
  errorCorreo.value = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.value)
    ? '' : 'Ingresa un correo electrónico válido.'
  errorClave.value = contrasena.value.trim() ? '' : 'Ingresa tu contraseña.'
  if (!errorCorreo.value && !errorClave.value) {
    emit('acceder', { correo: correo.value, contrasena: contrasena.value })
  }
}
</script>

<template>
  <main class="inicio">
    <section aria-labelledby="titulo">
      <strong>BANDUAIRLINES</strong>
      <h1 id="titulo">Bienvenido de nuevo</h1>
      <slot name="aviso" />
      <p>Ingresa a tu cuenta para consultar tus puntos y beneficios.</p>
      <form novalidate :aria-busy="enviando" @submit.prevent="enviar" @input="emit('editar')">
        <label>
          Correo electrónico
          <input v-model.trim="correo" type="email" name="correo" required maxlength="150"
            autocomplete="username" :disabled="enviando" :aria-invalid="!!errorCorreo"
            :aria-describedby="errorCorreo ? 'error-correo' : undefined" @input="errorCorreo = ''" />
          <small v-if="errorCorreo" id="error-correo" role="alert">{{ errorCorreo }}</small>
        </label>
        <label>
          Contraseña
          <input v-model="contrasena" type="password" name="contrasena" required
            autocomplete="current-password" :disabled="enviando" :aria-invalid="!!errorClave"
            :aria-describedby="errorClave ? 'error-clave' : undefined" @input="errorClave = ''" />
          <small v-if="errorClave" id="error-clave" role="alert">{{ errorClave }}</small>
        </label>
        <p v-if="errorServidor" role="alert">{{ errorServidor }}</p>
        <button type="submit" :disabled="enviando">
          {{ enviando ? 'Iniciando sesión…' : 'Iniciar sesión' }}
        </button>
        <button class="recuperar" type="button" :disabled="enviando" @click="emit('recuperarContrasena')">
          Olvidé mi contraseña
        </button>
        <button type="button" :disabled="enviando" @click="emit('crearCuenta')">Crear una cuenta</button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.inicio {
  color-scheme: light;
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
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
}

.inicio, section, input, button { box-sizing: border-box; }

section, form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

section {
  width: min(560px, 100%);
  min-width: 0;
  background: var(--color-bg-surface);
  border-radius: 16px;
  padding: clamp(22px, 6vw, 48px);
}

strong { color: var(--azul); font-size: var(--font-size-xs); }
h1, p { margin: 0; }
h1 {
  font-family: var(--font-family-base);
  font-weight: var(--font-weight-bold);
  font-size: clamp(26px, 6vw, 34px);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-text-primary);
}

label { color: var(--color-secondary); font-weight: var(--font-weight-medium); }
input {
  display: block;
  width: 100%;
  margin: 4px 0 3px;
  padding: 0 10px;
  height: 47px;
  font-family: var(--font-family-base);
  font-weight: var(--font-weight-regular);
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  background: var(--color-bg-surface);
  border: 0;
  border-bottom: 1px solid var(--color-border-strong);
}

input:hover {
  border-bottom-color: var(--color-text-secondary);
}

input:focus-visible {
  border-bottom: 2px solid var(--azul);
}

button {
  background: var(--color-bg-surface);
  color: var(--azul);
  border: 1px solid var(--azul);
  border-radius: 10px;
  min-height: 48px;
  font: inherit;
  font-size: var(--font-size-md);
  cursor: pointer;
}

button[type="submit"] { background: var(--azul); color: var(--color-text-inverse); }
button:hover:enabled { background: var(--color-secondary); color: var(--color-text-inverse); }
button:disabled { opacity: .65; cursor: wait; }
button.recuperar {
  align-self: flex-start;
  font-size: var(--font-size-base);
  padding: 0;
  min-height: auto;
  border: none;
}
button.recuperar:hover:enabled { background: var(--color-bg-surface); color: var(--color-secondary); text-decoration: underline; }
:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: 3px; }
[role="alert"] { color: var(--color-danger); font-size: var(--font-size-sm); }
input[aria-invalid="true"] { border-color: var(--color-danger); }
input:-webkit-autofill {
  -webkit-text-fill-color: var(--color-text-primary);
  caret-color: var(--color-text-primary);
  -webkit-box-shadow: 0 0 0 1000px var(--color-bg-surface) inset;
  box-shadow: 0 0 0 1000px var(--color-bg-surface) inset;
}
</style>
