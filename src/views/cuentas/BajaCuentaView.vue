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
      <strong>BANDUAIRLINES</strong>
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
.inicio { --azul: var(--color-primary); display: grid; justify-items: center; align-items: start; min-height: 100dvh; padding: clamp(32px, 9vh, 94px) 16px; background: var(--color-bg-muted); color: var(--color-text-primary); text-align: left; font-family: var(--font-family-base); font-size: var(--font-size-base); line-height: var(--line-height-normal); }
.inicio, section, input, button { box-sizing: border-box; }
section, form { display: flex; flex-direction: column; gap: 18px; }
section { width: min(560px, 100%); background: var(--color-bg-surface); border-radius: 16px; padding: clamp(22px, 6vw, 48px); }
strong { color: var(--azul); font-size: var(--font-size-xs); }
h1, p { margin: 0; }
h1 { color: var(--color-text-primary); font-size: clamp(26px, 6vw, 34px); line-height: var(--line-height-tight); }
.aviso { padding: 14px; border-left: 4px solid var(--color-warning-accent); background: var(--color-warning-bg); }
label { color: var(--color-secondary); font-weight: var(--font-weight-semibold); }
input { display: block; width: 100%; margin-top: -12px; padding: 0 10px; height: 47px; font: inherit; color: var(--color-text-primary); background: var(--color-bg-surface); border: 0; border-bottom: 1px solid var(--color-border-strong); }
input[aria-invalid='true'] { border-color: var(--color-danger); }
.acciones { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
button { background: var(--color-bg-surface); color: var(--azul); border: 1px solid var(--azul); border-radius: 10px; min-height: 48px; padding: 0 18px; font: inherit; cursor: pointer; }
button.primario { background: var(--azul); color: var(--color-text-inverse); }
button.peligro { background: var(--color-danger); color: var(--color-text-inverse); border-color: var(--color-danger); }
button:hover:enabled { filter: brightness(.88); }
button:disabled { opacity: .65; cursor: wait; }
:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: 3px; }
[role='alert'] { color: var(--color-danger); font-size: var(--font-size-sm); }
</style>
