<script setup lang="ts">
import { ref, watch } from 'vue'
import type { SolicitudInicioSesion } from '../services/inicioSesionService'

const props = defineProps<{ enviando: boolean; autenticado: boolean; errorServidor: string }>()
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

watch(() => props.autenticado, () => {
  correo.value = ''
  contrasena.value = ''
})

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
      <h1 id="titulo"><slot name="titulo">Bienvenido de nuevo</slot></h1>
      <slot name="aviso" />
      <slot v-if="autenticado" name="sesion" />
      <template v-else>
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
      </template>
    </section>
  </main>
</template>

<style scoped>
.inicio {
  color-scheme: light;
  --azul: #005be7;
  display: grid;
  justify-items: center;
  align-items: start;
  min-height: 100dvh;
  padding: clamp(32px, 9vh, 94px) 16px;
  background: #d9d9d9;
  color: #151515;
  text-align: left;
  font: 16px/1.2 Inter, "Segoe UI", sans-serif;
  letter-spacing: normal;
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
  background: white;
  border-radius: 16px;
  padding: clamp(22px, 6vw, 48px);
}

strong { color: var(--azul); font-size: 12px; }
h1, p { margin: 0; }
h1 {
  font: 700 clamp(26px, 6vw, 34px)/1.2 Inter, "Segoe UI", sans-serif;
  letter-spacing: normal;
  color: #00245b;
}

label { color: #002e74; font-weight: 500; }
input {
  display: block;
  width: 100%;
  margin: 4px 0 3px;
  padding: 0 10px;
  height: 47px;
  font: 400 18px Inter, "Segoe UI", sans-serif;
  color: #161616;
  background: white;
  border: 0;
  border-bottom: 1px solid #8797aa;
}

input:hover {
  border-bottom-color: #4d6684;
}

input:focus-visible {
  border-bottom: 2px solid var(--azul);
}

button {
  background: white;
  color: var(--azul);
  border: 1px solid var(--azul);
  border-radius: 10px;
  min-height: 48px;
  font: inherit;
  font-size: 18px;
  cursor: pointer;
}

button[type="submit"] { background: var(--azul); color: white; }
button:hover:enabled { background: #00378a; color: white; }
button:disabled { opacity: .65; cursor: wait; }
button.recuperar {
  align-self: flex-start;
  font-size: 16px;
  padding: 0;
  min-height: auto;
  border: none;
}
button.recuperar:hover:enabled { background: white; color: #00378a; text-decoration: underline; }
:focus-visible { outline: 2px solid #00378a; outline-offset: 3px; }
[role="alert"] { color: #a11b29; font-size: 15px; }
input[aria-invalid="true"] { border-color: #a11b29; }
input:-webkit-autofill {
  -webkit-text-fill-color: #161616;
  caret-color: #161616;
  -webkit-box-shadow: 0 0 0 1000px #fff inset;
  box-shadow: 0 0 0 1000px #fff inset;
}
</style>
