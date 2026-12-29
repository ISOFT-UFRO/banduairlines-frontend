<script setup lang="ts">
import type { SolicitudCambioCorreo } from '../../services/cuentas/cambioCorreoService'

interface Props {
  estado: 'correo' | 'codigo' | 'actualizado'
  correoActual: string
  correoNuevo: string
  codigo: string
  solicitud: SolicitudCambioCorreo | null
  errorGeneral: string
  errorCorreo: string
  errorCodigo: string
  mensajeEstado: string
  enviando: boolean
  confirmando: boolean
  cancelando: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  editarCorreo: [valor: string]
  editarCodigo: [valor: string]
  solicitar: [correo: string]
  validarCorreo: [mensaje: string]
  confirmar: []
  reenviar: []
  cancelar: []
  volver: []
}>()

function enviarSolicitud(evento: SubmitEvent) {
  if (props.enviando || props.confirmando || props.cancelando) return
  const formulario = evento.currentTarget as HTMLFormElement
  const campo = formulario.elements.namedItem('correoNuevo') as HTMLInputElement | null
  const correo = campo?.value.trim() ?? ''
  if (!campo || !campo.validity.valid || correo.length > 150) {
    const mensaje = !correo
      ? 'Ingresa un correo electr\u00f3nico.'
      : correo.length > 150
        ? 'Usa un m\u00e1ximo de 150 caracteres.'
        : 'Ingresa un correo electr\u00f3nico v\u00e1lido.'
    emit('validarCorreo', mensaje)
    campo?.focus()
    return
  }
  emit('solicitar', correo)
}

function enviarCodigo(evento: SubmitEvent) {
  evento.preventDefault()
  if (props.confirmando || props.enviando || props.cancelando) return
  if (!/^\d{6}$/.test(props.codigo)) {
    const campo = (evento.currentTarget as HTMLFormElement).elements.namedItem('codigo') as HTMLInputElement | null
    campo?.focus()
    emit('confirmar')
    return
  }
  emit('confirmar')
}

function fechaExpiracion(fecha: string | undefined) {
  if (!fecha) return ''
  const valor = new Date(fecha)
  return Number.isNaN(valor.getTime()) ? '' : valor.toLocaleString()
}
</script>

<template>
  <main class="cambio-correo">
    <section class="cambio-correo-card" aria-labelledby="titulo-cambio-correo" :aria-busy="enviando || confirmando || cancelando">
      <p class="cambio-correo-marca">BANDUAIRLINES</p>
      <h1 id="titulo-cambio-correo">
        {{ estado === 'codigo' ? 'Confirma tu nuevo correo' : estado === 'actualizado' ? 'Correo actualizado' : 'Actualizar correo' }}
      </h1>

      <template v-if="estado === 'correo'">
        <p>Correo actual: <strong>{{ correoActual }}</strong></p>
        <p>Te enviaremos un código de seis dígitos al correo nuevo. El cambio se aplica cuando lo confirmes.</p>
        <form class="cambio-correo-formulario" novalidate @submit.prevent="enviarSolicitud">
          <div class="cambio-correo-campo">
            <label for="correo-nuevo">Nuevo correo electrónico</label>
            <input
              id="correo-nuevo"
              name="correoNuevo"
              type="email"
              autocomplete="email"
              inputmode="email"
              maxlength="150"
              required
              :value="correoNuevo"
              :disabled="enviando || confirmando || cancelando"
              :aria-invalid="Boolean(errorCorreo)"
              :aria-describedby="errorCorreo ? 'error-correo-nuevo' : undefined"
              @input="emit('editarCorreo', ($event.target as HTMLInputElement).value)"
            />
            <small v-if="errorCorreo" id="error-correo-nuevo" class="cambio-correo-error" role="alert">{{ errorCorreo }}</small>
          </div>
          <p v-if="errorGeneral" class="cambio-correo-error" role="alert">{{ errorGeneral }}</p>
          <p v-if="mensajeEstado" class="cambio-correo-exito" role="status" aria-live="polite">{{ mensajeEstado }}</p>
          <button class="cambio-correo-boton cambio-correo-boton--principal" type="submit" :disabled="enviando || confirmando || cancelando">
            {{ enviando ? 'Enviando código…' : 'Enviar código' }}
          </button>
          <button class="cambio-correo-boton cambio-correo-boton--secundario" type="button" :disabled="enviando || confirmando || cancelando" @click="emit('volver')">Volver</button>
        </form>
      </template>

      <template v-else-if="estado === 'codigo'">
        <p>Enviamos un código a <strong>{{ solicitud?.correoEnmascarado }}</strong>. Confirma el cambio para actualizar tu cuenta.</p>
        <p v-if="solicitud?.fechaExpiracion" class="cambio-correo-ayuda">Vence: {{ fechaExpiracion(solicitud.fechaExpiracion) }}</p>
        <p v-if="mensajeEstado" class="cambio-correo-exito" role="status" aria-live="polite">{{ mensajeEstado }}</p>
        <form class="cambio-correo-formulario" novalidate @submit="enviarCodigo">
          <div class="cambio-correo-campo">
            <label for="codigo-cambio-correo">Código de verificación</label>
            <input
              id="codigo-cambio-correo"
              name="codigo"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              pattern="[0-9]{6}"
              minlength="6"
              maxlength="6"
              required
              :value="codigo"
              :disabled="enviando || confirmando || cancelando"
              :aria-invalid="Boolean(errorCodigo)"
              :aria-describedby="errorCodigo ? 'error-codigo-cambio-correo' : 'ayuda-codigo-cambio-correo'"
              @input="emit('editarCodigo', ($event.target as HTMLInputElement).value)"
            />
            <small id="ayuda-codigo-cambio-correo" class="cambio-correo-ayuda">Ingresa exactamente seis dígitos.</small>
            <small v-if="errorCodigo" id="error-codigo-cambio-correo" class="cambio-correo-error" role="alert">{{ errorCodigo }}</small>
          </div>
          <p v-if="errorGeneral" class="cambio-correo-error" role="alert">{{ errorGeneral }}</p>
          <button class="cambio-correo-boton cambio-correo-boton--principal" type="submit" :disabled="enviando || confirmando || cancelando || codigo.length !== 6">
            {{ confirmando ? 'Confirmando…' : 'Confirmar correo' }}
          </button>
          <button class="cambio-correo-boton cambio-correo-boton--secundario" type="button" :disabled="enviando || confirmando || cancelando" @click="emit('reenviar')">
            {{ enviando ? 'Enviando código…' : 'Enviar un código nuevo' }}
          </button>
          <button class="cambio-correo-enlace" type="button" :disabled="enviando || confirmando || cancelando" @click="emit('cancelar')">
            {{ cancelando ? 'Cancelando…' : 'Cancelar solicitud' }}
          </button>
        </form>
      </template>

      <template v-else>
        <p role="status" aria-live="polite">{{ mensajeEstado || 'El correo de tu cuenta se actualizó correctamente.' }}</p>
        <p>Correo actual: <strong>{{ correoActual }}</strong></p>
        <button class="cambio-correo-boton cambio-correo-boton--principal" type="button" @click="emit('volver')">Volver a Cuentas</button>
      </template>
    </section>
  </main>
</template>

<style scoped>
.cambio-correo,
.cambio-correo * { box-sizing: border-box; }
.cambio-correo {
  width: 100%;
  min-width: 0;
  min-height: 100dvh;
  display: grid;
  justify-items: center;
  align-content: start;
  padding: clamp(1.5rem, 8vh, 5rem) 1rem;
  background: var(--color-bg-muted);
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
  text-align: left;
  overflow-wrap: anywhere;
}
.cambio-correo-card {
  width: min(35rem, 100%);
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: clamp(1.5rem, 6vw, 3rem);
  border-radius: 1rem;
  background: var(--color-bg-surface);
  box-shadow: var(--shadow-lg);
  color: var(--color-text-primary);
}
.cambio-correo-marca { margin: 0; color: var(--color-primary); font-size: var(--font-size-xs); font-weight: var(--font-weight-bold); letter-spacing: var(--letter-spacing-wide); }
h1 { margin: 0; color: var(--color-text-primary); font-size: clamp(1.65rem, 5vw, 2rem); line-height: var(--line-height-tight); }
.cambio-correo-card > p { margin: 0; }
.cambio-correo-formulario { display: flex; flex-direction: column; gap: 1rem; }
.cambio-correo-campo { min-width: 0; display: flex; flex-direction: column; gap: .45rem; }
label { color: var(--color-text-primary); font-weight: var(--font-weight-semibold); }
input {
  width: 100%;
  min-height: 2.9rem;
  padding: .55rem .75rem;
  border: 1px solid var(--color-border-strong);
  border-radius: .4rem;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  font: inherit;
}
input:focus-visible, button:focus-visible { outline: 3px solid var(--color-border-focus); outline-offset: 2px; }
input[aria-invalid="true"] { border-color: var(--color-danger); }
.cambio-correo-ayuda { color: var(--color-text-secondary); font-size: var(--font-size-xs); }
.cambio-correo-error { margin: 0; color: var(--color-danger); font-size: var(--font-size-sm); }
.cambio-correo-exito { margin: 0; color: var(--color-success); font-size: var(--font-size-sm); }
.cambio-correo-boton {
  min-height: 2.9rem;
  padding: .65rem 1rem;
  border: 1px solid var(--color-primary);
  border-radius: .45rem;
  font: inherit;
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}
.cambio-correo-boton:disabled, .cambio-correo-enlace:disabled { cursor: wait; opacity: .65; }
.cambio-correo-boton--principal { background: var(--color-primary); color: var(--color-text-inverse); }
.cambio-correo-boton--principal:hover:enabled { background: var(--color-primary-hover); }
.cambio-correo-boton--secundario { background: var(--color-bg-surface); color: var(--color-primary); }
.cambio-correo-boton--secundario:hover:enabled { background: var(--color-primary-soft); }
.cambio-correo-enlace { align-self: flex-start; min-height: 2.5rem; padding: .25rem 0; border: 0; background: transparent; color: var(--color-primary); font: inherit; text-decoration: underline; cursor: pointer; }
@media (max-width: 600px) {
  .cambio-correo { padding: 1rem; }
  .cambio-correo-card { padding: 1.4rem; }
}
</style>
