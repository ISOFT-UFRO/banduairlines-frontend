<script setup lang="ts">
import { nextTick, reactive, ref, watch } from 'vue'

interface DatosRegistroPasajero {
  nombres: string
  apellidos: string
  correo: string
  contrasena: string
  confirmacionContrasena: string
}

const props = withDefaults(
  defineProps<{
    enviando?: boolean
    errorServidor?: string | null
    errorCorreoServidor?: string | null
    erroresServidor?: Partial<Record<keyof DatosRegistroPasajero, string>>
    mensajeExito?: string | null
  }>(),
  {
    enviando: false,
    errorServidor: null,
    errorCorreoServidor: null,
    erroresServidor: () => ({}),
    mensajeExito: null,
  },
)

const emit = defineEmits<{
  registrar: [datos: DatosRegistroPasajero]
  limpiarErrorCorreo: []
  limpiarErrorServidor: [campo: keyof DatosRegistroPasajero]
}>()

const formulario = ref<HTMLFormElement | null>(null)
const datos = reactive<DatosRegistroPasajero>({
  nombres: '',
  apellidos: '',
  correo: '',
  contrasena: '',
  confirmacionContrasena: '',
})

const errores = reactive<Partial<Record<keyof DatosRegistroPasajero, string>>>({})
const reglaContrasena = /^[\p{L}\p{N}.-]{8,32}$/u

const camposObligatorios: Array<keyof DatosRegistroPasajero> = [
  'nombres',
  'apellidos',
  'correo',
  'contrasena',
  'confirmacionContrasena',
]

const etiquetas: Record<keyof DatosRegistroPasajero, string> = {
  nombres: 'Nombres',
  apellidos: 'Apellidos',
  correo: 'Correo electrónico',
  contrasena: 'Contraseña',
  confirmacionContrasena: 'Confirmar contraseña',
}

function limpiarError(campo: keyof DatosRegistroPasajero) {
  delete errores[campo]
}

function limpiarCampo(campo: keyof DatosRegistroPasajero) {
  limpiarError(campo)
  emit('limpiarErrorServidor', campo)
}

function limpiarErroresContrasena() {
  limpiarCampo('contrasena')
  limpiarCampo('confirmacionContrasena')
}

async function enfocarPrimerError() {
  await nextTick()
  formulario.value
    ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
    ?.focus()
}

function validarFormulario(): boolean {
  for (const campo of camposObligatorios) {
    const esContrasena = campo === 'contrasena' || campo === 'confirmacionContrasena'
    const estaVacio = esContrasena ? datos[campo].length === 0 : datos[campo].trim().length === 0

    if (estaVacio) {
      errores[campo] = `${etiquetas[campo]} es obligatorio.`
    }
  }

  const correo = formulario.value?.elements.namedItem('correo') as HTMLInputElement | null
  if (datos.nombres.trim().length > 80) errores.nombres = 'Usa un máximo de 80 caracteres.'
  if (datos.apellidos.trim().length > 80) errores.apellidos = 'Usa un máximo de 80 caracteres.'
  if (datos.correo.trim().length > 150) errores.correo = 'Usa un máximo de 150 caracteres.'
  if (datos.correo.trim() && correo && !correo.validity.valid) {
    errores.correo = 'Ingresa un correo electrónico válido.'
  }

  if (datos.contrasena && !reglaContrasena.test(datos.contrasena)) {
    errores.contrasena = 'Usa entre 8 y 32 caracteres: letras, números, puntos o guiones.'
  }

  if (
    datos.contrasena &&
    datos.confirmacionContrasena &&
    datos.contrasena !== datos.confirmacionContrasena
  ) {
    errores.confirmacionContrasena = 'Las contraseñas no coinciden.'
  }

  return Object.keys(errores).length === 0
}

function enviarRegistro() {
  if (props.enviando) return

  for (const campo of camposObligatorios) limpiarError(campo)

  if (!validarFormulario()) {
    void enfocarPrimerError()
    return
  }

  emit('registrar', {
    nombres: datos.nombres.trim(),
    apellidos: datos.apellidos.trim(),
    correo: datos.correo.trim(),
    contrasena: datos.contrasena,
    confirmacionContrasena: datos.confirmacionContrasena,
  })
}

watch(
  () => props.mensajeExito,
  (mensaje) => {
    if (!mensaje) return

    datos.contrasena = ''
    datos.confirmacionContrasena = ''
    for (const campo of camposObligatorios) limpiarError(campo)
  },
)

watch(
  () => JSON.stringify(props.erroresServidor ?? {}),
  (errores) => {
    if (errores && errores !== '{}') void enfocarPrimerError()
  },
)
</script>

<template>
  <div class="registro-pasajero-contenedor">
    <main class="registro-pasajero">
      <section class="registro-card" aria-labelledby="registro-titulo">
      <header class="registro-header">
        <p class="registro-marca">BANDUAIRLINES</p>
        <h1 id="registro-titulo" class="registro-titulo">Crea tu cuenta</h1>
        <p class="registro-descripcion">
          Comienza en nivel Básico y disfruta de tus próximos viajes.
        </p>
      </header>

      <p v-if="props.errorServidor" class="registro-mensaje registro-mensaje--error" role="alert">
        {{ props.errorServidor }}
      </p>
      <p v-if="props.mensajeExito" class="registro-mensaje registro-mensaje--exito" role="status" aria-live="polite">
        {{ props.mensajeExito }}
      </p>

      <form ref="formulario" class="registro-formulario" novalidate @submit.prevent="enviarRegistro">
        <div class="registro-campo">
          <label for="registro-nombres">Nombres</label>
          <input
            id="registro-nombres"
            v-model="datos.nombres"
            name="nombres"
            type="text"
            autocomplete="given-name"
            maxlength="80"
            required
            :disabled="props.enviando"
            :aria-invalid="Boolean(errores.nombres || props.erroresServidor?.nombres)"
            :aria-describedby="errores.nombres || props.erroresServidor?.nombres ? 'error-nombres' : undefined"
            @input="limpiarCampo('nombres')"
          />
          <span
            v-if="errores.nombres || props.erroresServidor?.nombres"
            id="error-nombres"
            class="registro-error"
          >{{ errores.nombres ?? props.erroresServidor?.nombres }}</span>
        </div>

        <div class="registro-campo">
          <label for="registro-apellidos">Apellidos</label>
          <input
            id="registro-apellidos"
            v-model="datos.apellidos"
            name="apellidos"
            type="text"
            autocomplete="family-name"
            maxlength="80"
            required
            :disabled="props.enviando"
            :aria-invalid="Boolean(errores.apellidos || props.erroresServidor?.apellidos)"
            :aria-describedby="errores.apellidos || props.erroresServidor?.apellidos ? 'error-apellidos' : undefined"
            @input="limpiarCampo('apellidos')"
          />
          <span
            v-if="errores.apellidos || props.erroresServidor?.apellidos"
            id="error-apellidos"
            class="registro-error"
          >{{ errores.apellidos ?? props.erroresServidor?.apellidos }}</span>
        </div>

        <div class="registro-campo">
          <label for="registro-correo">Correo electrónico</label>
          <input
            id="registro-correo"
            v-model.trim="datos.correo"
            name="correo"
            type="email"
            autocomplete="email"
            inputmode="email"
            maxlength="150"
            required
            :disabled="props.enviando"
            :aria-invalid="Boolean(errores.correo || props.errorCorreoServidor || props.erroresServidor?.correo)"
            :aria-describedby="errores.correo || props.errorCorreoServidor || props.erroresServidor?.correo ? 'error-correo' : undefined"
            @input="limpiarCampo('correo'); emit('limpiarErrorCorreo')"
          />
          <span
            v-if="errores.correo || props.erroresServidor?.correo || props.errorCorreoServidor"
            id="error-correo"
            class="registro-error"
          >{{ errores.correo ?? props.erroresServidor?.correo ?? props.errorCorreoServidor }}</span>
        </div>

        <div class="registro-campo">
          <label for="registro-contrasena">Contraseña</label>
          <input
            id="registro-contrasena"
            v-model="datos.contrasena"
            name="contrasena"
            type="password"
            autocomplete="new-password"
            minlength="8"
            maxlength="32"
            required
            :disabled="props.enviando"
            :aria-invalid="Boolean(errores.contrasena || props.erroresServidor?.contrasena)"
            :aria-describedby="errores.contrasena || props.erroresServidor?.contrasena ? 'error-contrasena' : undefined"
            @input="limpiarErroresContrasena"
          />
          <span
            v-if="errores.contrasena || props.erroresServidor?.contrasena"
            id="error-contrasena"
            class="registro-error"
          >{{ errores.contrasena ?? props.erroresServidor?.contrasena }}</span>
        </div>

        <div class="registro-campo">
          <label for="registro-confirmacion">Confirmar contraseña</label>
          <input
            id="registro-confirmacion"
            v-model="datos.confirmacionContrasena"
            name="confirmacionContrasena"
            type="password"
            autocomplete="new-password"
            minlength="8"
            maxlength="32"
            required
            :disabled="props.enviando"
            :aria-invalid="Boolean(errores.confirmacionContrasena || props.erroresServidor?.confirmacionContrasena)"
            :aria-describedby="errores.confirmacionContrasena || props.erroresServidor?.confirmacionContrasena ? 'error-confirmacion' : undefined"
            @input="limpiarErroresContrasena"
          />
          <span
            v-if="errores.confirmacionContrasena || props.erroresServidor?.confirmacionContrasena"
            id="error-confirmacion"
            class="registro-error"
          >{{ errores.confirmacionContrasena ?? props.erroresServidor?.confirmacionContrasena }}</span>
        </div>
        <p class="registro-ayuda">
          Contraseña: de 8 a 32 caracteres. Letras, números, puntos o guiones.
        </p>

        <button v-if="!props.mensajeExito" class="registro-boton" type="submit" :disabled="props.enviando">
          {{ props.enviando ? 'Creando cuenta…' : 'Crear cuenta' }}
        </button>
        <RouterLink class="registro-inicio" to="/cuentas/inicio-sesion">
          {{ props.mensajeExito ? 'Iniciar sesión' : 'Ya tengo cuenta' }}
        </RouterLink>
      </form>
      </section>
    </main>
  </div>
</template>

<style scoped>
.registro-pasajero-contenedor,
.registro-pasajero-contenedor * {
  box-sizing: border-box;
}

.registro-pasajero,
.registro-pasajero * {
  box-sizing: border-box;
}

.registro-pasajero {
  color-scheme: light;
  min-height: calc(100svh - 6rem);
  width: 100%;
  display: grid;
  place-items: start center;
  padding: clamp(1.5rem, 4vw, 3rem);
  background: var(--color-bg-muted);
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
  text-align: left;
}

.registro-card {
  width: min(100%, 35rem);
  min-height: 0;
  padding: clamp(1.75rem, 4vw, 3rem);
  border: 1px solid var(--color-border);
  border-radius: 0.75rem;
  background: var(--color-bg-surface);
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
}

.registro-header {
  margin-bottom: 1.35rem;
}

.registro-marca {
  margin: 0 0 0.65rem;
  color: var(--color-primary);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  text-transform: uppercase;
}

.registro-titulo {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(1.65rem, 4vw, 2rem);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-tight);
  line-height: var(--line-height-tight);
}

.registro-descripcion {
  margin: 0.6rem 0 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.registro-formulario {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr;
  align-content: start;
  gap: 1rem;
}

.registro-campo {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.registro-boton {
  grid-column: 1 / -1;
}

.registro-campo label {
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.registro-campo input {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.35rem 0.15rem;
  border: 0;
  border-bottom: 1px solid var(--color-border-strong);
  border-radius: 0;
  outline: none;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-base);
  transition: border-color 120ms ease, box-shadow 120ms ease;
}

.registro-campo input::placeholder {
  color: var(--color-text-placeholder);
  opacity: 1;
}

.registro-campo input:hover {
  border-bottom-color: var(--color-text-secondary);
}

.registro-campo input:focus-visible {
  border-bottom-color: var(--color-border-focus);
  box-shadow: 0 1px 0 var(--color-border-focus);
}

.registro-campo input[aria-invalid="true"] {
  border-bottom-color: var(--color-danger);
}

.registro-error {
  color: var(--color-danger);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.registro-ayuda {
  margin: -0.55rem 0 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.registro-mensaje {
  margin: 0 0 1.25rem;
  padding: 0.85rem 1rem;
  border: 1px solid transparent;
  border-radius: 0.6rem;
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
}

.registro-mensaje--error {
  border-color: var(--color-danger-border);
  background: var(--color-danger-bg);
  color: var(--color-danger);
}

.registro-mensaje--exito {
  border-color: var(--color-success-border);
  background: var(--color-success-bg);
  color: var(--color-success);
}

.registro-boton {
  min-height: 2.75rem;
  margin-top: 0.2rem;
  padding: 0.65rem 1.15rem;
  border: 0;
  border-radius: 0.45rem;
  background: var(--color-primary);
  color: var(--color-text-inverse);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition: background-color 120ms ease, transform 120ms ease;
}

.registro-boton:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.registro-boton:active:not(:disabled) {
  transform: translateY(1px);
}

.registro-boton:focus-visible {
  outline: 3px solid rgb(0 91 234 / 28%);
  outline-offset: 3px;
}

.registro-boton:disabled {
  cursor: wait;
  opacity: 0.72;
}

.registro-inicio {
  display: inline-block;
  justify-self: start;
  padding: 0.1rem 0;
  border: 0;
  background: transparent;
  color: var(--color-primary);
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  text-align: left;
  text-decoration: none;
}

.registro-inicio:hover {
  color: var(--color-primary-hover);
  text-decoration: underline;
}

.registro-inicio:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 3px;
}

@media (max-width: 1200px) {
  .registro-nav-link--opcional {
    display: none;
  }
}

@media (max-width: 760px) {
  .registro-navegacion {
    min-height: 4rem;
    gap: 0.65rem;
    padding: 0 0.85rem;
  }

  .registro-logo-icono {
    width: 2.8rem;
    height: 2rem;
  }

  .registro-logo span {
    font-size: var(--font-size-xs);
  }

  .registro-navegacion-enlaces {
    gap: 0.7rem;
  }

  .registro-nav-link {
    font-size: var(--font-size-2xs);
  }

  .registro-nav-login {
    padding: 0.42rem 0.55rem;
    font-size: var(--font-size-2xs);
  }

  .registro-nav-viajes {
    display: none;
  }

  .registro-nav-perfil {
    width: 1.8rem;
    height: 1.8rem;
  }
}

@media (max-width: 600px) {
  .registro-pasajero {
    min-height: calc(100svh - 4rem);
    padding: 1rem;
  }

  .registro-card {
    min-height: 0;
    padding: 1.5rem;
  }

  .registro-formulario {
    flex: initial;
    align-content: stretch;
  }
}
</style>
