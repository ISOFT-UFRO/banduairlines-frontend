<script setup lang="ts">
import { ref, watch } from 'vue'
import type { NuevaContrasena } from '../../services/cuentas/recuperacionService'

const titulos = {
  solicitud: 'Recupera tu contraseña',
  enviado: 'Revisa tu correo',
  reenviado: 'Enlace reenviado',
  validando: 'Verificación del enlace',
  nueva: 'Crea una nueva contraseña',
  actualizada: 'Contraseña actualizada',
  invalido: 'El enlace ya no es válido',
}
const props = defineProps<{
  estado: keyof typeof titulos
  correo: string
  ocupado: boolean
  error: string
  motivo: string
}>()
const emit = defineEmits<{
  solicitar: [correo: string]
  guardar: [datos: NuevaContrasena]
  reintentar: []
  reiniciar: []
  iniciarSesion: []
  editar: []
}>()

const errorLocal = ref('')
watch(() => props.estado, () => { errorLocal.value = '' })

function editar() {
  errorLocal.value = ''
  emit('editar')
}

function enviar(evento: SubmitEvent) {
  if (props.ocupado) return
  const datos = new FormData(evento.currentTarget as HTMLFormElement)
  if (props.estado === 'solicitud') {
    const correo = String(datos.get('correo')).trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) || correo.length > 150) {
      errorLocal.value = 'Ingresa un correo electrónico válido.'
      return
    }
    emit('solicitar', correo)
  } else if (props.estado === 'nueva') {
    const nuevaContrasena = String(datos.get('nuevaContrasena'))
    const confirmacionContrasena = String(datos.get('confirmacionContrasena'))
    if (nuevaContrasena.length < 8 || nuevaContrasena.length > 32 ||
        !/^[\p{L}\p{N}.-]+$/u.test(nuevaContrasena)) {
      errorLocal.value = 'La contraseña no cumple los requisitos indicados.'
      return
    }
    if (nuevaContrasena !== confirmacionContrasena) {
      errorLocal.value = 'Las contraseñas no coinciden.'
      return
    }
    emit('guardar', { nuevaContrasena, confirmacionContrasena })
  }
}
</script>

<template>
  <main class="recuperacion">
    <section aria-labelledby="titulo-recuperacion" :aria-busy="ocupado">
      <strong>BANDUAIRLINES</strong>
      <h1 id="titulo-recuperacion" aria-live="polite">{{ titulos[estado] }}</h1>

      <form v-if="estado === 'solicitud' || estado === 'nueva'" :key="estado"
        novalidate @submit.prevent="enviar" @input="editar">
        <template v-if="estado === 'solicitud'">
          <p>Te enviaremos un enlace para crear una nueva contraseña.</p>
          <label>Correo electrónico
            <input name="correo" type="email" autocomplete="email" maxlength="150"
              required :disabled="ocupado" />
          </label>
        </template>
        <template v-else>
          <p>Elige una contraseña para volver a acceder a tu cuenta.</p>
          <label>Nueva contraseña
            <input name="nuevaContrasena" type="password" autocomplete="new-password"
              required aria-describedby="reglas" :disabled="ocupado" />
          </label>
          <label>Confirmar nueva contraseña
            <input name="confirmacionContrasena" type="password" autocomplete="new-password"
              required :disabled="ocupado" />
          </label>
          <small id="reglas">Usa entre 8 y 32 caracteres: letras, números, puntos o guiones.</small>
        </template>
        <p v-if="errorLocal || error" role="alert">{{ errorLocal || error }}</p>
        <button type="submit" :disabled="ocupado">
          {{ estado === 'solicitud' ? (ocupado ? 'Enviando…' : 'Enviar enlace')
            : (ocupado ? 'Guardando…' : 'Guardar contraseña') }}
        </button>
      </form>

      <template v-else-if="estado === 'enviado' || estado === 'reenviado'">
        <p>Si existe una cuenta asociada a {{ correo }}, recibirás un enlace de recuperación.</p>
        <p class="aviso">Usa solo el último enlace. Es de un solo uso y vence en 10 minutos por
          defecto. Revisa también la carpeta de correo no deseado.</p>
        <p v-if="error" role="alert">{{ error }}</p>
        <button v-if="estado === 'enviado' || estado === 'reenviado'" :disabled="ocupado" @click="emit('solicitar', correo)">
          {{ ocupado ? 'Reenviando…' : (estado === 'reenviado' ? 'Reenviar otro enlace' : 'Reenviar enlace') }}
        </button>
        <button class="enlace" :disabled="ocupado" @click="emit('reiniciar')">Usar otro correo</button>
      </template>

      <template v-else-if="estado === 'validando'">
        <p v-if="ocupado" role="status">Estamos comprobando tu enlace…</p>
        <template v-else>
          <p role="alert">{{ error }}</p>
          <button @click="emit('reintentar')">Reintentar</button>
        </template>
      </template>

      <template v-else-if="estado === 'invalido'">
        <p>{{ motivo }} Solicita uno nuevo para continuar.</p>
        <p class="aviso fallo" role="alert">No se modificó tu contraseña.</p>
        <button @click="emit('reiniciar')">Solicitar nuevo enlace</button>
      </template>

      <p v-else role="status">Tu contraseña se cambió correctamente. El enlace de recuperación ya fue utilizado.</p>

      <button type="button"
        :class="{ enlace: !['nueva', 'actualizada', 'reenviado'].includes(estado),
          secundario: estado === 'nueva', principal: ['actualizada', 'reenviado'].includes(estado) }"
        @click="emit('iniciarSesion')">
        {{ estado === 'nueva' ? 'Cancelar' : 'Volver al inicio de sesión' }}
      </button>
    </section>
  </main>
</template>

<style scoped>
.recuperacion {
  --azul: var(--color-primary);
  display: grid;
  justify-items: center;
  align-items: start;
  min-height: 100dvh;
  padding: clamp(32px, 8vh, 80px) 16px;
  background: var(--color-bg-muted);
  color: var(--color-text-primary);
  text-align: left;
  font-family: var(--font-family-base);
  font-size: var(--font-size-base);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  overflow-wrap: anywhere;
}
.recuperacion, section, input, button, a { box-sizing: border-box; }
section, form { display: flex; flex-direction: column; gap: 20px; }
section {
  width: min(560px, 100%);
  min-width: 0;
  padding: clamp(22px, 6vw, 48px);
  border-radius: 16px;
  background: var(--color-bg-surface);
}
strong { color: var(--azul); font-size: var(--font-size-xs); }
p, h1 { margin: 0; }
h1 {
  font-family: var(--font-family-base);
  font-weight: var(--font-weight-bold);
  font-size: clamp(26px, 6vw, 34px);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-text-primary);
}
label { color: var(--color-text-primary); font-weight: var(--font-weight-medium); }
input {
  display: block;
  width: 100%;
  margin: 4px 0 10px;
  height: 47px;
  padding: 0 10px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  border: 0;
  border-bottom: 1px solid var(--color-border-strong);
  font-family: var(--font-family-base);
  font-weight: var(--font-weight-regular);
  font-size: var(--font-size-md);
}
small { font-size: var(--font-size-xs); }
.aviso { background: var(--color-info-bg); color: var(--color-text-primary); padding: 16px; border-radius: 8px; line-height: var(--line-height-normal); }
.fallo { background: var(--color-danger-bg); }
[role="alert"] { color: var(--color-danger); }
a, .enlace { color: var(--azul); text-decoration: none; }
button, .principal, .secundario {
  display: grid;
  place-items: center;
  min-height: 48px;
  border: 1px solid var(--azul);
  border-radius: 10px;
  background: var(--azul);
  color: var(--color-text-inverse);
  font: inherit;
  font-size: var(--font-size-md);
  cursor: pointer;
}
.secundario { background: var(--color-bg-surface); color: var(--azul); }
.enlace {
  background: transparent;
  color: var(--azul);
  padding: 0;
  align-self: flex-start;
  border: 0;
  min-height: auto;
  font-size: var(--font-size-base);
}
button:disabled { opacity: .65; cursor: wait; }
button:not(.enlace):enabled:hover, .principal:hover, .secundario:hover { background: var(--color-secondary); color: var(--color-text-inverse); }
.enlace:hover, a:not(.principal, .secundario):hover { text-decoration: underline; }
:focus-visible { outline: 2px solid var(--color-border-focus); outline-offset: 3px; }
</style>
