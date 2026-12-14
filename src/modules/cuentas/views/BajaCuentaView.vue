<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  enviando: boolean
  completada: boolean
  errorServidor: string
  errorContrasena: string
}>()
const emit = defineEmits<{
  confirmar: [datos: { contrasenaActual: string }]
  cancelar: []
  volverLogin: []
}>()
const contrasenaActual = ref('')
const errorLocal = ref('')
watch(() => props.completada, (terminada) => {
  if (terminada) contrasenaActual.value = ''
})

function enviar() {
  if (props.enviando || props.completada) return
  errorLocal.value = contrasenaActual.value ? '' : 'Ingresa tu contraseña actual.'
  if (!errorLocal.value) emit('confirmar', { contrasenaActual: contrasenaActual.value })
}
</script>

<template>
  <main class="inicio">
    <section aria-labelledby="titulo-baja">
      <strong>BANDUAIRLINES · CUENTAS</strong>
      <template v-if="completada">
        <h1 id="titulo-baja">Cuenta desactivada</h1>
        <p role="status">La cuenta fue desactivada y los datos personales fueron anonimizados. Los registros asociados se conservarán.</p>
        <button type="button" class="primario" @click="emit('volverLogin')">Volver al inicio de sesión</button>
      </template>
      <template v-else>
        <h1 id="titulo-baja">Dar de baja mi cuenta</h1>
        <p>Esta acción desactivará tu cuenta y anonimizará tus datos personales. Los registros asociados se conservarán.</p>
        <p class="aviso">Ingresa tu contraseña actual para confirmar. La cuenta no se desactivará hasta que el servidor confirme la solicitud.</p>
        <form novalidate :aria-busy="enviando" @submit.prevent="enviar">
          <label for="contrasena-actual">Contraseña actual</label>
          <input id="contrasena-actual" v-model="contrasenaActual" type="password" name="contrasenaActual" autocomplete="current-password" required maxlength="128" :aria-invalid="Boolean(errorLocal || errorContrasena)" :aria-describedby="errorLocal || errorContrasena ? 'error-contrasena' : undefined" @input="errorLocal = ''">
          <p id="error-contrasena" v-if="errorLocal || errorContrasena" role="alert">{{ errorLocal || errorContrasena }}</p>
          <p v-if="errorServidor" role="alert">{{ errorServidor }}</p>
          <div class="acciones">
            <button type="button" :disabled="enviando" @click="emit('cancelar')">Cancelar</button>
            <button type="submit" class="peligro" :disabled="enviando">{{ enviando ? 'Procesando…' : 'Confirmar baja' }}</button>
          </div>
        </form>
      </template>
    </section>
  </main>
</template>

<style scoped>
.inicio { --azul: #005be7; display: grid; justify-items: center; align-items: start; min-height: 100dvh; padding: clamp(32px, 9vh, 94px) 16px; background: #d9d9d9; color: #151515; text-align: left; font: 16px/1.35 Inter, 'Segoe UI', sans-serif; }
.inicio, section, input, button { box-sizing: border-box; }
section, form { display: flex; flex-direction: column; gap: 18px; }
section { width: min(560px, 100%); background: white; border-radius: 16px; padding: clamp(22px, 6vw, 48px); }
strong { color: var(--azul); font-size: 12px; }
h1, p { margin: 0; }
h1 { color: #00245b; font-size: clamp(26px, 6vw, 34px); line-height: 1.2; }
.aviso { padding: 14px; border-left: 4px solid #c97a00; background: #fff7e8; }
label { color: #002e74; font-weight: 600; }
input { display: block; width: 100%; margin-top: -12px; padding: 0 10px; height: 47px; font: inherit; color: #161616; background: white; border: 0; border-bottom: 1px solid #b6bdc7; }
input[aria-invalid='true'] { border-color: #a11b29; }
.acciones { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
button { background: white; color: var(--azul); border: 1px solid var(--azul); border-radius: 10px; min-height: 48px; padding: 0 18px; font: inherit; cursor: pointer; }
button.primario { background: var(--azul); color: white; }
button.peligro { background: #a11b29; color: white; border-color: #a11b29; }
button:hover:enabled { filter: brightness(.88); }
button:disabled { opacity: .65; cursor: wait; }
:focus-visible { outline: 2px solid #00378a; outline-offset: 3px; }
[role='alert'] { color: #a11b29; font-size: 15px; }
</style>
