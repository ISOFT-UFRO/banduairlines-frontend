<script setup lang="ts">
import { inject, nextTick, onMounted, reactive, shallowRef, useId } from 'vue'
import { actualizarDatosSesion, limpiarSesionLocal } from '../services/inicioSesionService'
import { crearServicioPerfil, mensajePerfil, sesionPerfilVencida, solicitudPerfilKey, type SolicitudAutenticada,
  type TipoDocumento, type SolicitudCorreo, type UsuarioPerfil } from '../services/perfilService'

const props = defineProps<{ solicitar?: SolicitudAutenticada }>()
const emit = defineEmits<{ perfilActualizado: [usuario: UsuarioPerfil] }>()
const solicitar = props.solicitar ?? inject(solicitudPerfilKey)
const api = solicitar ? crearServicioPerfil(solicitar) : null
const id = useId()
const tituloVista = shallowRef<HTMLElement | null>(null)
const pantalla = shallowRef<'perfil' | 'datos' | 'correo' | 'clave'>('perfil')
const locationDisponible = location.protocol !== 'file:'
const existeRF7 = Object.keys(import.meta.glob('./ProgramaFrecuentePage.vue')).length > 0
function ruta(destino: string) {
  if (location.protocol === 'file:') return
  window.history.pushState({}, '', destino)
  window.dispatchEvent(new PopStateEvent('popstate'))
}
const perfil = shallowRef<UsuarioPerfil | null>(null)
const datos = reactive({ nombres: '', apellidos: '', tipo: '' as TipoDocumento | '', numero: '' })
const correo = reactive({ nuevo: '', codigo: '', pendiente: null as SolicitudCorreo | null })
const clave = reactive({ actual: '', nueva: '', confirmacion: '' })
const estado = () => reactive({ ocupado: false, error: '', exito: '' })
type Estado = ReturnType<typeof estado>
const carga = estado()
const estadoDatos = estado()
const estadoCorreo = estado()
const estadoClave = estado()
const avisoPerfil = shallowRef('')
const sesionVencida = shallowRef(false)
const niveles: Record<string, string> = { BASICO: 'Básico', PLATA: 'Plata', ORO: 'Oro' }

function manejarSesionVencida(error: unknown): boolean {
  if (!sesionPerfilVencida(error)) return false
  limpiarSesionLocal()
  sesionVencida.value = true
  return true
}

function volverAlInicioSesion() {
  window.history.pushState({}, '', '/cuentas/inicio-sesion')
  window.dispatchEvent(new PopStateEvent('popstate'))
}

function abrir(vista: 'datos' | 'correo' | 'clave') {
  avisoPerfil.value = ''
  if (vista === 'datos' && perfil.value) {
    datos.nombres = perfil.value.nombres
    datos.apellidos = perfil.value.apellidos
    datos.tipo = ''
    datos.numero = ''
    estadoDatos.error = ''
  }
  if (vista === 'correo' && !correo.pendiente) {
    correo.nuevo = ''
    correo.codigo = ''
    estadoCorreo.error = ''
  }
  if (vista === 'clave') {
    clave.actual = clave.nueva = clave.confirmacion = ''
    estadoClave.error = ''
  }
  pantalla.value = vista
  void nextTick(() => tituloVista.value?.focus())
}

function volver(mensaje = '') {
  if (pantalla.value === 'clave') clave.actual = clave.nueva = clave.confirmacion = ''
  avisoPerfil.value = mensaje
  pantalla.value = 'perfil'
  void nextTick(() => tituloVista.value?.focus())
}

function informar(estado: Estado, mensaje: string) {
  estado.exito = ''
  estado.error = mensaje
}

async function ejecutar(estado: Estado, accion: () => Promise<void>, respaldo: string) {
  if (estado.ocupado) return
  estado.ocupado = true
  estado.error = ''
  estado.exito = ''
  try { await accion() }
  catch (error) {
    if (!manejarSesionVencida(error)) informar(estado, mensajePerfil(error, respaldo))
  }
  finally { estado.ocupado = false }
}

async function cargar() {
  if (!api) return
  await ejecutar(carga, async () => {
    const usuario = await api.consultar()
    perfil.value = usuario
    datos.nombres = usuario.nombres
    datos.apellidos = usuario.apellidos
  }, 'No se pudo cargar tu perfil.')
}
onMounted(cargar)

async function guardarDatos() {
  if (!api || !perfil.value || estadoDatos.ocupado) return
  const nombres = datos.nombres.normalize('NFC').trim()
  const apellidos = datos.apellidos.normalize('NFC').trim()
  const numeroDocumento = datos.numero.trim()
  const tipoDocumento = datos.tipo
  const nombreValido = /^\p{L}[\p{L}\p{M} ]*$/u
  if (![nombres, apellidos].every((v) => v.length <= 80 && nombreValido.test(v))) {
    return informar(estadoDatos, 'Escribe nombres y apellidos válidos, de hasta 80 caracteres.')
  }
  if (Boolean(tipoDocumento) !== Boolean(numeroDocumento)) {
    return informar(estadoDatos, 'Completa el tipo y el número del documento, o deja ambos vacíos.')
  }
  if (numeroDocumento && (numeroDocumento.length > 30 || !/^[\p{L}\p{N}.-]+$/u.test(numeroDocumento))) {
    return informar(estadoDatos, 'El número admite hasta 30 letras, números, puntos o guiones.')
  }
  const cambios = {
    ...(nombres !== perfil.value.nombres ? { nombres } : {}),
    ...(apellidos !== perfil.value.apellidos ? { apellidos } : {}),
  }
  if (!Object.keys(cambios).length && !tipoDocumento) return informar(estadoDatos, 'No hay cambios para guardar.')
  await ejecutar(estadoDatos, async () => {
    const respuesta = await api.actualizar(tipoDocumento ? { ...cambios, tipoDocumento, numeroDocumento } : cambios)
    actualizarDatosSesion({ nombres: respuesta.nombres, apellidos: respuesta.apellidos })
    if (perfil.value) perfil.value = { ...perfil.value, nombres: respuesta.nombres, apellidos: respuesta.apellidos }
    datos.nombres = respuesta.nombres
    datos.apellidos = respuesta.apellidos
    datos.tipo = ''
    datos.numero = ''
    if (perfil.value) emit('perfilActualizado', perfil.value)
    volver('Tus datos se actualizaron correctamente.')
  }, 'No se pudieron guardar los datos.')
}

async function enviarCodigo() {
  if (!api || !perfil.value || estadoCorreo.ocupado) return
  const nuevoCorreo = correo.nuevo.trim()
  if (nuevoCorreo.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nuevoCorreo)) {
    return informar(estadoCorreo, 'Escribe un correo válido de hasta 150 caracteres.')
  }
  if (nuevoCorreo.toLowerCase() === perfil.value.correo.toLowerCase()) {
    return informar(estadoCorreo, 'El correo nuevo debe ser distinto del actual.')
  }
  await ejecutar(estadoCorreo, async () => {
    correo.pendiente = await api.solicitarCorreo(nuevoCorreo)
    correo.codigo = ''
    estadoCorreo.exito = 'Código enviado. Tu correo actual no ha cambiado.'
  }, 'No se pudo solicitar el código.')
}

async function resolverCorreo(confirmar: boolean) {
  if (!api || !correo.pendiente || estadoCorreo.ocupado) return
  const { idSolicitud } = correo.pendiente
  const codigo = correo.codigo.trim()
  if (confirmar && !/^\d{6}$/.test(codigo)) return informar(estadoCorreo, 'Escribe el código de seis dígitos.')
  await ejecutar(estadoCorreo, async () => {
    if (confirmar) {
      const usuario = await api.confirmarCorreo(idSolicitud, codigo)
      actualizarDatosSesion({ correo: usuario.correo })
      if (perfil.value) {
        perfil.value = { ...perfil.value, correo: usuario.correo }
        emit('perfilActualizado', perfil.value)
      }
      volver('Correo actualizado.')
    } else {
      await api.cancelarCorreo(idSolicitud)
      volver('Solicitud cancelada. Tu correo sigue siendo el mismo.')
    }
    correo.nuevo = ''
    correo.codigo = ''
    correo.pendiente = null
  }, confirmar ? 'No se pudo confirmar el correo.' : 'No se pudo cancelar la solicitud.')
}

async function guardarClave() {
  if (!api || estadoClave.ocupado) return
  if (!clave.actual.trim()) return informar(estadoClave, 'Ingresa tu contraseña actual.')
  if (clave.nueva.length < 8 || clave.nueva.length > 32 || !/^[\p{L}\p{N}.-]+$/u.test(clave.nueva)) {
    return informar(estadoClave, 'Usa de 8 a 32 caracteres: letras, números, puntos o guiones.')
  }
  if (clave.nueva !== clave.confirmacion) return informar(estadoClave, 'Las contraseñas nuevas no coinciden.')
  await ejecutar(estadoClave, async () => {
    await api.cambiarClave({ contrasenaActual: clave.actual, nuevaContrasena: clave.nueva, confirmacionContrasena: clave.confirmacion })
    clave.actual = clave.nueva = clave.confirmacion = ''
    volver('Contraseña actualizada.')
  }, 'No se pudo cambiar la contraseña.')
}

function fecha(iso: string) {
  const valor = new Date(iso)
  return Number.isNaN(valor.getTime()) ? '' : valor.toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })
}
</script>

<template>
  <div class="rf5">
    <header class="marca"><strong>✈ BANDUAIRLINES</strong><span>Mi cuenta</span></header>
    <main class="contenedor" :class="{ 'contenedor-editor': pantalla !== 'perfil' }">
      <p v-if="!api" role="status">Inicia sesión para acceder a tu perfil.</p>
      <p v-else-if="carga.ocupado" role="status">Cargando perfil…</p>
      <div v-else-if="carga.error" class="tarjeta">
        <p role="alert">{{ carga.error }}</p><button type="button" @click="cargar">Reintentar</button>
      </div>
      <section v-else-if="sesionVencida" class="tarjeta">
        <p role="alert">Tu sesión venció. Inicia sesión de nuevo para continuar.</p>
        <button type="button" @click="volverAlInicioSesion">Volver al inicio de sesión</button>
      </section>
      <template v-else-if="perfil">
        <template v-if="pantalla === 'perfil'">
          <h1 ref="tituloVista" tabindex="-1">Mi cuenta</h1>
          <p class="persona">{{ perfil.nombres }} {{ perfil.apellidos }}</p>
          <p v-if="perfil.nivel" class="nivel">Nivel actual: {{ niveles[perfil.nivel] }}</p>
          <nav class="pestanas" aria-label="Secciones de mi cuenta">
            <button type="button" class="primario" aria-current="page">Datos personales</button>
            <button v-if="perfil.rol === 'PASAJERO' && existeRF7" type="button" @click="ruta('/cuentas/fidelizacion')">Nivel y beneficios</button>
          </nav>
          <p v-if="avisoPerfil" class="aviso" role="status">{{ avisoPerfil }}</p>
          <div class="rejilla">
            <section class="tarjeta">
              <h2>Datos personales</h2>
              <dl><dt>Nombres</dt><dd>{{ perfil.nombres }}</dd><dt>Apellidos</dt><dd>{{ perfil.apellidos }}</dd></dl>
              <button type="button" @click="abrir('datos')">Modificar datos personales</button>
            </section>
            <section class="tarjeta">
              <h2>Acceso y seguridad</h2>
              <dl><dt>Correo electrónico</dt><dd>{{ perfil.correo }}</dd></dl>
              <button type="button" @click="abrir('correo')">Cambiar correo</button>
              <button type="button" @click="abrir('clave')">Cambiar contraseña</button>
            </section>
            <section class="tarjeta baja" v-if="perfil.rol === 'PASAJERO' && locationDisponible">
              <div><h2>Dar de baja mi cuenta</h2><p>La cuenta se desactivará y tus datos personales se anonimizarán. Los registros asociados se conservarán.</p></div>
              <button type="button" class="peligro" @click="ruta('/cuentas/baja')">Solicitar baja</button>
            </section>
          </div>
        </template>
        <section v-else class="tarjeta editor" :aria-labelledby="id + '-titulo'">
          <strong class="sobrelinea">BANDUAIRLINES · CUENTAS</strong>
          <template v-if="pantalla === 'datos'">
            <h1 :id="id + '-titulo'" ref="tituloVista" tabindex="-1">Modifica tus datos</h1>
            <p>Actualiza los nombres y apellidos de tu cuenta.</p>
            <form novalidate :aria-busy="estadoDatos.ocupado" @submit.prevent="guardarDatos">
              <fieldset :disabled="estadoDatos.ocupado">
                <label>Nombres<input v-model="datos.nombres" name="nombres" maxlength="80" autocomplete="given-name" required /></label>
                <label>Apellidos<input v-model="datos.apellidos" name="apellidos" maxlength="80" autocomplete="family-name" required /></label>
                <p class="ayuda">Usa solo letras y espacios.</p>
                <details>
                  <summary>Actualizar documento (opcional)</summary>
                  <label>Tipo de documento<select v-model="datos.tipo" name="tipoDocumento"><option value="">Seleccionar</option><option value="RUT">RUT</option><option value="PASAPORTE">Pasaporte</option><option value="OTRO">Otro</option></select></label>
                  <label>Número de documento<input v-model="datos.numero" name="numeroDocumento" maxlength="30" /></label>
                </details>
                <p v-if="estadoDatos.error" role="alert">{{ estadoDatos.error }}</p>
                <button type="submit">{{ estadoDatos.ocupado ? 'Guardando…' : 'Guardar cambios' }}</button>
                <button type="button" @click="volver()">Cancelar</button>
              </fieldset>
            </form>
          </template>
          <template v-else-if="pantalla === 'correo'">
            <h1 :id="id + '-titulo'" ref="tituloVista" tabindex="-1">{{ correo.pendiente ? 'Verifica tu nuevo correo' : 'Cambia tu correo' }}</h1>
            <form v-if="!correo.pendiente" novalidate :aria-busy="estadoCorreo.ocupado" @submit.prevent="enviarCodigo">
              <fieldset :disabled="estadoCorreo.ocupado">
                <p>Correo actual: {{ perfil.correo }}</p>
                <label>Nuevo correo electrónico<input v-model="correo.nuevo" name="nuevoCorreo" type="email" maxlength="150" required /></label>
                <p class="ayuda">Tu correo actual se mantiene hasta confirmar el código.</p>
                <p v-if="estadoCorreo.error" role="alert">{{ estadoCorreo.error }}</p>
                <button type="submit">{{ estadoCorreo.ocupado ? 'Enviando…' : 'Enviar código' }}</button>
                <button type="button" @click="volver()">Cancelar</button>
              </fieldset>
            </form>
            <form v-else novalidate :aria-busy="estadoCorreo.ocupado" @submit.prevent="resolverCorreo(true)">
              <fieldset :disabled="estadoCorreo.ocupado">
                <p>Enviamos un código a {{ correo.pendiente.correoEnmascarado }}.</p>
                <label>Código de verificación<input v-model="correo.codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required /></label>
                <p class="ayuda">Si cancelas, se conserva tu correo actual y el código queda invalidado.</p>
                <p v-if="fecha(correo.pendiente.fechaExpiracion)" class="ayuda">Vence: {{ fecha(correo.pendiente.fechaExpiracion) }}.</p>
                <p v-if="estadoCorreo.error" role="alert">{{ estadoCorreo.error }}</p>
                <p v-if="estadoCorreo.exito" role="status">{{ estadoCorreo.exito }}</p>
                <button type="submit">{{ estadoCorreo.ocupado ? 'Procesando…' : 'Confirmar nuevo correo' }}</button>
                <button type="button" @click="resolverCorreo(false)">Cancelar cambio</button>
                <button type="button" class="texto-boton" @click="enviarCodigo">Reenviar código</button>
              </fieldset>
            </form>
          </template>
          <template v-else>
            <h1 :id="id + '-titulo'" ref="tituloVista" tabindex="-1">Cambia tu contraseña</h1>
            <p>Confirma tu contraseña actual para guardar una nueva.</p>
            <form novalidate :aria-busy="estadoClave.ocupado" @submit.prevent="guardarClave">
              <fieldset :disabled="estadoClave.ocupado">
                <label>Contraseña actual<input v-model="clave.actual" name="contrasenaActual" type="password" autocomplete="current-password" required /></label>
                <label>Nueva contraseña<input v-model="clave.nueva" name="nuevaContrasena" type="password" autocomplete="new-password" maxlength="32" required /></label>
                <label>Confirmar nueva contraseña<input v-model="clave.confirmacion" name="confirmacionContrasena" type="password" autocomplete="new-password" maxlength="32" required /></label>
                <p class="ayuda">Usa entre 8 y 32 caracteres: letras, números, puntos o guiones.</p>
                <p v-if="estadoClave.error" role="alert">{{ estadoClave.error }}</p>
                <button type="submit">{{ estadoClave.ocupado ? 'Guardando…' : 'Guardar contraseña' }}</button>
                <button type="button" @click="volver()">Cancelar</button>
              </fieldset>
            </form>
          </template>
        </section>
      </template>
    </main>
  </div>
</template>

<style scoped>
.rf5 { --azul: #005be7; --oscuro: #06234b; min-height: 100vh; color: var(--oscuro); background: #d9d9d9; font: 16px/1.4 Inter, 'Segoe UI', sans-serif; text-align: left; letter-spacing: normal; }
.marca { box-sizing: border-box; display: flex; justify-content: space-between; align-items: center; padding: 16px clamp(20px, 4vw, 72px); background: white; color: #002854; }
.marca span { border: 1px solid #8ba9d4; border-radius: 20px; padding: 5px 18px; }
.contenedor { box-sizing: border-box; width: min(100%, 1450px); margin: auto; padding: 38px clamp(16px, 5vw, 86px) 60px; }
.contenedor-editor { display: grid; justify-items: center; }
h1, h2, p, dl, dt, dd { margin: 0; }
h1 { font-size: clamp(26px, 4vw, 40px); font-weight: 700; line-height: 1.17; }
h2 { font-size: 22px; line-height: 1.25; }
.persona { margin-top: 4px; }
.nivel { color: #0057bb; font-size: .87rem; }
.pestanas { display: flex; gap: 12px; flex-wrap: wrap; margin: 20px 0 24px; }
.pestanas button { min-width: min(100%, 174px); }
.rejilla { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 310px), 1fr)); gap: 16px; align-items: start; }
.tarjeta { border-radius: 14px; background: white; padding: clamp(18px, 2vw, 30px); display: grid; align-content: start; gap: 12px; box-sizing: border-box; min-width: 0; }
.baja { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; }
.baja h2 { font-size: 17px; }
.baja p { font-size: .9rem; }
dt { font-weight: 600; font-size: .9rem; }
dd { margin: 4px 0 10px; overflow-wrap: anywhere; }
button { min-height: 40px; padding: 7px 14px; font: inherit; font-size: .94rem; border: 1px solid #80a6d8; border-radius: 8px; color: #00428e; background: white; cursor: pointer; justify-self: start; }
button.primario, button[type='submit'] { color: white; background: var(--azul); border-color: var(--azul); }
button.peligro { color: #9d1d2f; border-color: #c5808b; }
button.texto-boton { border: 0; text-decoration: underline; }
.aviso { padding: 12px 16px; background: #b8d3fa; border-radius: 8px; margin-bottom: 16px; }
.editor { width: min(100%, 550px); padding: clamp(22px, 4vw, 48px); }
.editor h1 { font-size: clamp(24px, 4vw, 34px); }
.sobrelinea { font-size: .74rem; color: #00428e; }
fieldset { display: grid; min-width: 0; gap: 11px; margin: 0; padding: 0; border: 0; }
.editor button { width: 100%; }
button:disabled, fieldset:disabled { opacity: .75; cursor: wait; }
label { display: grid; gap: 3px; font-weight: 600; font-size: .92rem; }
input, select { box-sizing: border-box; min-height: 42px; width: 100%; padding: 6px 8px; font: inherit; color: #151515; border: 0; border-bottom: 1px solid #bbc6d3; background: white; }
.ayuda, details { font-size: .88rem; color: #475569; }
details[open] label { margin-top: 8px; }
[role='alert'] { color: #9d1d2f; }
:focus-visible { outline: 2px solid #00378a; outline-offset: 3px; }
</style>
