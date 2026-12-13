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
</script>

<template>
  <div class="registro-pasajero-contenedor">
    <header class="registro-navegacion">
      <a class="registro-logo" href="/" aria-label="BanduAirlines, inicio">
        <svg class="registro-logo-icono" viewBox="0 0 72 48" aria-hidden="true">
          <path d="M3 39C18 29 29 13 52 4c6-2 11-2 17-1-4 14-13 26-26 34-12 8-26 8-40 2Z" fill="currentColor" />
          <path d="M12 35C26 27 41 17 61 6M19 38c12-5 23-12 35-23M28 40c9-4 16-9 23-16" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.4" />
        </svg>
        <span>BANDAIRLINES</span>
      </a>

      <nav class="registro-navegacion-enlaces" aria-label="Navegación principal">
        <span class="registro-nav-link registro-nav-link--activo">Comprar<br />Vuelos</span>
        <span class="registro-nav-link">Check-in<br />Online</span>
        <span class="registro-nav-link registro-nav-link--opcional">Estado de<br />Vuelo</span>
        <span class="registro-nav-link registro-nav-link--opcional">Gestionar Mi<br />Reserva</span>
        <span class="registro-nav-link registro-nav-link--opcional">Servicios<br />Adicionales</span>
      </nav>

      <div class="registro-navegacion-acciones">
        <a class="registro-nav-login" href="/cuentas/inicio-sesion">Iniciar Sesión /<br />Registrarse</a>
        <span class="registro-nav-viajes">Mis<br />Viajes</span>
        <span class="registro-nav-perfil" aria-label="Perfil">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="8" r="3.2" />
            <path d="M5.8 19c.6-3.1 2.8-4.8 6.2-4.8s5.6 1.7 6.2 4.8" />
          </svg>
        </span>
      </div>
    </header>

  <main class="registro-pasajero">
    <section class="registro-card" aria-labelledby="registro-titulo">
      <header class="registro-header">
        <p class="registro-marca">BANDAIRLINES · CUENTAS</p>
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
            placeholder="Diego"
            maxlength="80"
            required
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
            placeholder="Torres"
            maxlength="80"
            required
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
            placeholder="diego.torres@example.com"
            maxlength="150"
            required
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
            placeholder="•••••••••••"
            minlength="8"
            maxlength="32"
            required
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
            placeholder="•••••••••••"
            minlength="8"
            maxlength="32"
            required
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

        <button class="registro-boton" type="submit" :disabled="props.enviando">
          {{ props.enviando ? 'Creando cuenta…' : 'Crear cuenta' }}
        </button>
        <a class="registro-inicio" href="/cuentas/inicio-sesion">
          Ya tengo cuenta
        </a>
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

.registro-navegacion {
  width: 100%;
  min-height: 6rem;
  padding: 0 clamp(1rem, 3vw, 3rem);
  display: flex;
  align-items: center;
  gap: clamp(0.75rem, 1.8vw, 2rem);
  background: #fff;
  color: #132b70;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.registro-logo {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.3rem;
  color: #142873;
  text-decoration: none;
}

.registro-logo-icono {
  width: 4.1rem;
  height: 2.8rem;
  flex: 0 0 auto;
}

.registro-logo span {
  color: #142873;
  font-size: 1.18rem;
  font-style: italic;
  font-weight: 900;
  letter-spacing: -0.055em;
  white-space: nowrap;
}

.registro-navegacion-enlaces {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: flex-end;
  gap: clamp(0.8rem, 2.1vw, 2.4rem);
  margin-left: auto;
}

.registro-nav-link {
  color: #191919;
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.08;
  white-space: nowrap;
}

.registro-nav-link--activo {
  color: #183c9a;
  font-weight: 700;
}

.registro-navegacion-acciones {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 0.7rem;
}

.registro-nav-login {
  padding: 0.55rem 0.9rem;
  border: 1px solid #153b91;
  border-radius: 999px;
  color: #143a8f;
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.1;
  text-align: center;
  text-decoration: none;
  white-space: nowrap;
}

.registro-nav-login:hover {
  background: #f1f5ff;
}

.registro-nav-viajes {
  padding: 0.55rem 0.9rem;
  border-radius: 999px;
  background: #123d91;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.05;
  text-align: center;
}

.registro-nav-perfil {
  width: 2.1rem;
  height: 2.1rem;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: #123d91;
}

.registro-nav-perfil svg {
  width: 1.2rem;
  height: 1.2rem;
  fill: none;
  stroke: #fff;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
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
  place-items: center;
  padding: clamp(1.5rem, 4vw, 3rem);
  background: #d9d9d9;
  color: #102d52;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  text-align: left;
}

.registro-card {
  width: min(100%, 35rem);
  min-height: 53.5rem;
  padding: clamp(1.75rem, 4vw, 3rem);
  border: 1px solid #f0f0f0;
  border-radius: 0.75rem;
  background: #fff;
  box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 7%);
  display: flex;
  flex-direction: column;
}

.registro-header {
  margin-bottom: 1.35rem;
}

.registro-marca {
  margin: 0 0 0.65rem;
  color: #075bd8;
  font-size: 0.62rem;
  font-weight: 750;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.registro-titulo {
  margin: 0;
  color: #102d52;
  font-size: clamp(1.65rem, 4vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.registro-descripcion {
  margin: 0.6rem 0 0;
  color: #394d65;
  font-size: 0.82rem;
  line-height: 1.5;
}

.registro-formulario {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr;
  align-content: space-between;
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
  color: #183654;
  font-size: 0.76rem;
  font-weight: 600;
}

.registro-campo input {
  width: 100%;
  min-height: 2.75rem;
  padding: 0.35rem 0.15rem;
  border: 0;
  border-bottom: 1px solid #b6bdc7;
  border-radius: 0;
  outline: none;
  background: #fff;
  color: #233d5a;
  font: inherit;
  font-size: 0.84rem;
  transition: border-color 120ms ease, box-shadow 120ms ease;
}

.registro-campo input::placeholder {
  color: #233d5a;
  opacity: 1;
}

.registro-campo input:hover {
  border-bottom-color: #6c8095;
}

.registro-campo input:focus-visible {
  border-bottom-color: #075bd8;
  box-shadow: 0 1px 0 #075bd8;
}

.registro-campo input[aria-invalid="true"] {
  border-bottom-color: #bd3445;
}

.registro-error {
  color: #a52636;
  font-size: 0.72rem;
  line-height: 1.4;
}

.registro-ayuda {
  margin: -0.55rem 0 0;
  color: #53677e;
  font-size: 0.62rem;
  line-height: 1.4;
}

.registro-mensaje {
  margin: 0 0 1.25rem;
  padding: 0.85rem 1rem;
  border: 1px solid transparent;
  border-radius: 0.6rem;
  font-size: 0.9rem;
  line-height: 1.45;
}

.registro-mensaje--error {
  border-color: #f0c5cb;
  background: #fff2f3;
  color: #8d1f2d;
}

.registro-mensaje--exito {
  border-color: #b9dfca;
  background: #effaf3;
  color: #1c633b;
}

.registro-boton {
  min-height: 2.75rem;
  margin-top: 0.2rem;
  padding: 0.65rem 1.15rem;
  border: 0;
  border-radius: 0.45rem;
  background: #075bd8;
  color: #fff;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 120ms ease, transform 120ms ease;
}

.registro-boton:hover:not(:disabled) {
  background: #0349b5;
}

.registro-boton:active:not(:disabled) {
  transform: translateY(1px);
}

.registro-boton:focus-visible {
  outline: 3px solid rgb(7 91 216 / 28%);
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
  color: #075bd8;
  font: inherit;
  font-size: 0.75rem;
  font-weight: 500;
  text-align: left;
  text-decoration: none;
}

.registro-inicio:hover {
  color: #0349b5;
  text-decoration: underline;
}

.registro-inicio:focus-visible {
  outline: 2px solid #075bd8;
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
    font-size: 0.84rem;
  }

  .registro-navegacion-enlaces {
    gap: 0.7rem;
  }

  .registro-nav-link {
    font-size: 0.68rem;
  }

  .registro-nav-login {
    padding: 0.42rem 0.55rem;
    font-size: 0.62rem;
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
