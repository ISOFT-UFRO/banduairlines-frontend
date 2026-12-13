<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type {
  Administrador,
  AdministradoresPaginados,
  SolicitudCrearAdministrador,
} from '../services/administracionCuentasService'

interface Props {
  cargando: boolean
  paginado: AdministradoresPaginados | null
  pagina: number
  errorGeneral: string
  accesoDenegado: boolean
  detalle: Administrador | null
  cargandoDetalle: boolean
  creando: boolean
  erroresFormulario: Record<string, string>
  mensajeExito: string
  desactivandoId: number | null
  idUsuarioActual: number | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  recargar: [pagina: number]
  verDetalle: [id: number]
  crear: [datos: SolicitudCrearAdministrador]
  desactivar: [id: number]
}>()

const formulario = reactive<SolicitudCrearAdministrador>({
  nombres: '',
  apellidos: '',
  correo: '',
  contrasenaInicial: '',
})
const idEnConfirmacion = ref<number | null>(null)
const administradores = computed(() => props.paginado?.contenido ?? [])
const totalPaginas = computed(() => props.paginado?.totalPaginas ?? 0)

function limpiarFormulario() {
  formulario.nombres = ''
  formulario.apellidos = ''
  formulario.correo = ''
  formulario.contrasenaInicial = ''
}

function enviarFormulario() {
  if (props.creando) return
  emit('crear', {
    nombres: formulario.nombres.trim(),
    apellidos: formulario.apellidos.trim(),
    correo: formulario.correo.trim(),
    contrasenaInicial: formulario.contrasenaInicial,
  })
}

watch(() => props.mensajeExito, (mensaje) => {
  if (mensaje) limpiarFormulario()
})
</script>

<template>
  <main class="administracion-cuentas">
    <section class="admin-panel" aria-labelledby="titulo-administradores">
      <header class="admin-encabezado">
        <div>
          <p class="admin-etiqueta">BANDUAIRLINES · CUENTAS</p>
          <h1 id="titulo-administradores">Administrar cuentas</h1>
          <p class="admin-descripcion">Crea, consulta y desactiva cuentas de administrador.</p>
        </div>
        <button type="button" class="admin-boton admin-boton--secundario" :disabled="cargando" v-if="!accesoDenegado" @click="emit('recargar', pagina)">
          {{ cargando ? 'Actualizando…' : 'Actualizar lista' }}
        </button>
      </header>

      <p v-if="mensajeExito" class="admin-mensaje admin-mensaje--exito" role="status" aria-live="polite">
        {{ mensajeExito }}
      </p>
      <p v-if="errorGeneral" class="admin-mensaje admin-mensaje--error" role="alert">
        {{ errorGeneral }}
      </p>
      <section v-if="accesoDenegado" class="admin-aviso" role="alert" aria-labelledby="titulo-acceso-denegado">
        <h2 id="titulo-acceso-denegado">Acceso no autorizado</h2>
        <p>El servidor no autorizó la gestión de cuentas administrativas.</p>
      </section>
      <p v-else-if="cargando && !paginado" class="admin-estado" role="status">Cargando cuentas…</p>

      <template v-else-if="paginado && !accesoDenegado">
        <section class="admin-seccion" aria-labelledby="titulo-alta">
          <h2 id="titulo-alta">Crear cuenta de administrador</h2>
          <p class="admin-ayuda">La contraseña inicial debe tener entre 8 y 32 caracteres y usar letras, números, punto o guion.</p>
          <form class="admin-formulario" @submit.prevent="enviarFormulario">
            <div class="admin-campo">
              <label for="admin-nombres">Nombres</label>
              <input id="admin-nombres" v-model.trim="formulario.nombres" name="nombres" type="text" autocomplete="given-name" maxlength="80" required :aria-invalid="Boolean(erroresFormulario.nombres)" :aria-describedby="erroresFormulario.nombres ? 'error-admin-nombres' : undefined" />
              <small v-if="erroresFormulario.nombres" id="error-admin-nombres" class="admin-error">{{ erroresFormulario.nombres }}</small>
            </div>
            <div class="admin-campo">
              <label for="admin-apellidos">Apellidos</label>
              <input id="admin-apellidos" v-model.trim="formulario.apellidos" name="apellidos" type="text" autocomplete="family-name" maxlength="80" required :aria-invalid="Boolean(erroresFormulario.apellidos)" :aria-describedby="erroresFormulario.apellidos ? 'error-admin-apellidos' : undefined" />
              <small v-if="erroresFormulario.apellidos" id="error-admin-apellidos" class="admin-error">{{ erroresFormulario.apellidos }}</small>
            </div>
            <div class="admin-campo">
              <label for="admin-correo">Correo electrónico</label>
              <input id="admin-correo" v-model.trim="formulario.correo" name="correo" type="email" autocomplete="email" maxlength="150" required :aria-invalid="Boolean(erroresFormulario.correo)" :aria-describedby="erroresFormulario.correo ? 'error-admin-correo' : undefined" />
              <small v-if="erroresFormulario.correo" id="error-admin-correo" class="admin-error">{{ erroresFormulario.correo }}</small>
            </div>
            <div class="admin-campo">
              <label for="admin-contrasena">Contraseña inicial</label>
              <input id="admin-contrasena" v-model="formulario.contrasenaInicial" name="contrasenaInicial" type="password" autocomplete="new-password" minlength="8" maxlength="32" pattern="[\p{L}\p{N}.-]{8,32}" required :aria-invalid="Boolean(erroresFormulario.contrasenaInicial)" :aria-describedby="erroresFormulario.contrasenaInicial ? 'error-admin-contrasena' : 'ayuda-admin-contrasena'" />
              <small id="ayuda-admin-contrasena" class="admin-ayuda-campo">Entre 8 y 32 caracteres: letras, números, punto o guion.</small>
              <small v-if="erroresFormulario.contrasenaInicial" id="error-admin-contrasena" class="admin-error">{{ erroresFormulario.contrasenaInicial }}</small>
            </div>
            <div class="admin-formulario-acciones">
              <button type="submit" class="admin-boton admin-boton--principal" :disabled="creando">
                {{ creando ? 'Creando…' : 'Crear administrador' }}
              </button>
              <span v-if="creando" role="status" class="admin-ayuda">Esperando confirmación del servidor.</span>
            </div>
          </form>
        </section>

        <section class="admin-seccion" aria-labelledby="titulo-listado">
          <div class="admin-seccion-encabezado">
            <div>
              <h2 id="titulo-listado">Cuentas de administrador</h2>
              <p class="admin-ayuda">{{ paginado.totalElementos }} cuenta(s) registradas.</p>
            </div>
          </div>
          <div class="admin-tabla-contenedor">
            <table class="admin-tabla">
              <caption class="admin-solo-lectores">Cuentas de administrador disponibles</caption>
              <thead>
                <tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Acciones</th></tr>
              </thead>
              <tbody>
                <tr v-for="administrador in administradores" :key="administrador.idUsuario">
                  <td>{{ administrador.nombres }} {{ administrador.apellidos }}</td>
                  <td>{{ administrador.correo }}</td>
                  <td>{{ administrador.rol }}</td>
                  <td class="admin-acciones">
                    <button type="button" class="admin-enlace" :disabled="cargandoDetalle" @click="emit('verDetalle', administrador.idUsuario)">Ver detalle</button>
                    <button
                      v-if="administrador.idUsuario !== idUsuarioActual"
                      type="button"
                      class="admin-enlace admin-enlace--peligro"
                      :disabled="desactivandoId !== null"
                      @click="idEnConfirmacion = idEnConfirmacion === administrador.idUsuario ? null : administrador.idUsuario"
                    >
                      {{ desactivandoId === administrador.idUsuario ? 'Desactivando…' : 'Desactivar' }}
                    </button>
                    <div v-if="idEnConfirmacion === administrador.idUsuario" class="admin-confirmacion">
                      <p>La cuenta se desactivará y sus datos se anonimizarán. No se borrarán físicamente los registros asociados.</p>
                      <button type="button" class="admin-boton admin-boton--peligro" :disabled="desactivandoId !== null" @click="emit('desactivar', administrador.idUsuario); idEnConfirmacion = null">Confirmar desactivación</button>
                      <button type="button" class="admin-enlace" @click="idEnConfirmacion = null">Cancelar</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="administradores.length === 0">
                  <td colspan="4" class="admin-vacio">No hay cuentas de administrador para mostrar.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <nav v-if="totalPaginas > 1" class="admin-paginacion" aria-label="Paginación de administradores">
            <button type="button" class="admin-boton admin-boton--secundario" :disabled="cargando || pagina <= 0" @click="emit('recargar', pagina - 1)">Anterior</button>
            <span>Página {{ pagina + 1 }} de {{ totalPaginas }}</span>
            <button type="button" class="admin-boton admin-boton--secundario" :disabled="cargando || pagina >= totalPaginas - 1" @click="emit('recargar', pagina + 1)">Siguiente</button>
          </nav>
        </section>

        <section v-if="cargandoDetalle" class="admin-seccion" role="status">Cargando detalle…</section>
        <section v-else-if="detalle" class="admin-seccion" aria-labelledby="titulo-detalle">
          <h2 id="titulo-detalle">Detalle de la cuenta</h2>
          <dl class="admin-detalle">
            <div><dt>Nombres</dt><dd>{{ detalle.nombres }}</dd></div>
            <div><dt>Apellidos</dt><dd>{{ detalle.apellidos }}</dd></div>
            <div><dt>Correo</dt><dd>{{ detalle.correo }}</dd></div>
            <div><dt>Rol</dt><dd>{{ detalle.rol }}</dd></div>
            <div><dt>Nivel</dt><dd>{{ detalle.nivel ?? 'No aplica' }}</dd></div>
          </dl>
        </section>
      </template>
    </section>
  </main>
</template>

<style scoped>
.administracion-cuentas { text-align: left; min-height: calc(100vh - 4rem); padding: 2rem; background: #d9d9d9; color: #233d5a; }
.admin-panel { width: min(100%, 72rem); margin: 0 auto; padding: 2rem; border-radius: 1rem; background: #fff; box-shadow: 0 0.5rem 1.5rem rgb(24 45 75 / 12%); }
.admin-encabezado, .admin-seccion-encabezado { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.admin-etiqueta { margin: 0 0 .6rem; color: #005be7; font-size: .8rem; font-weight: 700; }
h1, h2, p { margin-top: 0; }
h1 { margin-bottom: .5rem; color: #17375e; font-size: clamp(1.6rem, 3vw, 2.2rem); }
h2 { margin-bottom: .75rem; color: #17375e; font-size: 1.25rem; }
.admin-descripcion, .admin-ayuda, .admin-ayuda-campo { color: #52657b; }
.admin-seccion { margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid #dce3ed; }
.admin-formulario { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
.admin-campo { display: flex; flex-direction: column; gap: .4rem; }
.admin-campo label { font-weight: 600; }
.admin-campo input { min-height: 2.75rem; padding: .65rem .75rem; border: 1px solid #aab8c9; border-radius: .35rem; color: #233d5a; font: inherit; }
.admin-campo input:focus-visible, button:focus-visible { outline: 3px solid #77aaff; outline-offset: 2px; }
.admin-formulario-acciones { grid-column: 1 / -1; display: flex; align-items: center; gap: 1rem; }
.admin-boton { min-height: 2.6rem; padding: .55rem 1rem; border: 1px solid transparent; border-radius: .4rem; font: inherit; font-weight: 600; cursor: pointer; }
.admin-boton:disabled, .admin-enlace:disabled { cursor: not-allowed; opacity: .6; }
.admin-boton--principal { background: #005be7; color: white; }
.admin-boton--secundario { border-color: #005be7; background: white; color: #005be7; }
.admin-boton--peligro { background: #a3212c; color: white; }
.admin-tabla-contenedor { overflow-x: auto; }
.admin-tabla { width: 100%; border-collapse: collapse; text-align: left; }
.admin-tabla th, .admin-tabla td { padding: .8rem .65rem; border-bottom: 1px solid #dce3ed; vertical-align: top; }
.admin-tabla th { color: #17375e; }
.admin-acciones { min-width: 12rem; }
.admin-enlace { margin: 0 .6rem .4rem 0; padding: 0; border: 0; background: transparent; color: #005be7; font: inherit; text-decoration: underline; cursor: pointer; }
.admin-enlace--peligro { color: #a3212c; }
.admin-confirmacion { max-width: 26rem; margin-top: .5rem; padding: .75rem; border: 1px solid #d8a0a4; border-radius: .5rem; background: #fff8f8; }
.admin-confirmacion p { margin-bottom: .75rem; }
.admin-paginacion { display: flex; align-items: center; justify-content: center; gap: 1rem; margin-top: 1rem; }
.admin-detalle { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem 1.5rem; }
.admin-detalle div { padding-bottom: .5rem; border-bottom: 1px solid #e1e7ef; }
.admin-detalle dt { color: #52657b; font-size: .9rem; }
.admin-detalle dd { margin: .25rem 0 0; font-weight: 600; overflow-wrap: anywhere; }
.admin-vacio, .admin-estado { padding: 1rem; text-align: center; }
.admin-aviso, .admin-mensaje { margin-top: 1rem; padding: .85rem 1rem; border-radius: .5rem; }
.admin-aviso, .admin-mensaje--error { border: 1px solid #b92c37; background: #fff2f2; color: #7c1720; }
.admin-mensaje--exito { border: 1px solid #21804b; background: #effaf3; color: #185b36; }
.admin-error { color: #a3212c; }
.admin-solo-lectores { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
@media (max-width: 700px) {
  .administracion-cuentas { padding: 1rem; }
  .admin-panel { padding: 1.25rem; }
  .admin-encabezado { flex-direction: column; }
  .admin-formulario, .admin-detalle { grid-template-columns: 1fr; }
  .admin-paginacion { flex-wrap: wrap; }
}
</style>
<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import type {
  Administrador,
  AdministradoresPaginados,
  SolicitudCrearAdministrador,
} from '../services/administracionCuentasService'

interface Props {
  cargando: boolean
  paginado: AdministradoresPaginados | null
  pagina: number
  errorGeneral: string
  accesoDenegado: boolean
  detalle: Administrador | null
  cargandoDetalle: boolean
  creando: boolean
  erroresFormulario: Record<string, string>
  mensajeExito: string
  desactivandoId: number | null
  idUsuarioActual: number | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  recargar: [pagina: number]
  verDetalle: [id: number]
  crear: [datos: SolicitudCrearAdministrador]
  editarCampo: [campo: string]
  desactivar: [id: number]
}>()

const formulario = reactive<SolicitudCrearAdministrador>({
  nombres: '',
  apellidos: '',
  correo: '',
  contrasenaInicial: '',
})
const formularioElemento = ref<HTMLFormElement | null>(null)
const idEnConfirmacion = ref<number | null>(null)
const administradores = computed(() => props.paginado?.contenido ?? [])
const totalPaginas = computed(() => props.paginado?.totalPaginas ?? 0)

function limpiarFormulario() {
  formulario.nombres = ''
  formulario.apellidos = ''
  formulario.correo = ''
  formulario.contrasenaInicial = ''
}

function alternarConfirmacion(id: number) {
  const expandir = idEnConfirmacion.value !== id
  idEnConfirmacion.value = expandir ? id : null
  void nextTick(() => {
    const idDestino = expandir ? `confirmar-admin-${id}` : `desactivar-admin-${id}`
    document.getElementById(idDestino)?.focus()
  })
}

function enfocarErrorFormulario() {
  void nextTick(() => {
    formularioElemento.value
      ?.querySelector<HTMLInputElement>('[aria-invalid="true"]')
      ?.focus()
  })
}

watch(
  () => JSON.stringify(props.erroresFormulario),
  (errores) => {
    if (errores && errores !== '{}') enfocarErrorFormulario()
  },
)

function enviarFormulario() {
  if (props.creando) return
  emit('crear', {
    nombres: formulario.nombres.trim(),
    apellidos: formulario.apellidos.trim(),
    correo: formulario.correo.trim(),
    contrasenaInicial: formulario.contrasenaInicial,
  })
}

watch(() => props.mensajeExito, (mensaje) => {
  if (mensaje) limpiarFormulario()
})
</script>

<template>
  <main class="administracion-cuentas">
    <section class="admin-panel" aria-labelledby="titulo-administradores">
      <header class="admin-encabezado">
        <div>
          <p class="admin-etiqueta">BANDUAIRLINES · CUENTAS</p>
          <h1 id="titulo-administradores">Administrar cuentas</h1>
          <p class="admin-descripcion">Crea, consulta y desactiva cuentas de administrador.</p>
        </div>
        <button type="button" class="admin-boton admin-boton--secundario" :disabled="cargando" v-if="!accesoDenegado" @click="emit('recargar', pagina)">
          {{ cargando ? 'Actualizando…' : 'Actualizar lista' }}
        </button>
      </header>

      <p v-if="mensajeExito" class="admin-mensaje admin-mensaje--exito" role="status" aria-live="polite">
        {{ mensajeExito }}
      </p>
      <p v-if="errorGeneral" class="admin-mensaje admin-mensaje--error" role="alert">
        {{ errorGeneral }}
      </p>
      <section v-if="accesoDenegado" class="admin-aviso" role="alert" aria-labelledby="titulo-acceso-denegado">
        <h2 id="titulo-acceso-denegado">Acceso no autorizado</h2>
        <p>El servidor no autorizó la gestión de cuentas administrativas.</p>
      </section>
      <p v-else-if="cargando && !paginado" class="admin-estado" role="status">Cargando cuentas…</p>

      <template v-else-if="paginado && !accesoDenegado">
        <section class="admin-seccion" aria-labelledby="titulo-alta">
          <h2 id="titulo-alta">Crear cuenta de administrador</h2>
          <p class="admin-ayuda">La contraseña inicial debe tener entre 8 y 32 caracteres y usar letras, números, punto o guion.</p>
          <form ref="formularioElemento" class="admin-formulario" @submit.prevent="enviarFormulario">
            <div class="admin-campo">
              <label for="admin-nombres">Nombres</label>
              <input id="admin-nombres" v-model.trim="formulario.nombres" name="nombres" type="text" autocomplete="given-name" maxlength="80" required :aria-invalid="Boolean(erroresFormulario.nombres)" :aria-describedby="erroresFormulario.nombres ? 'error-admin-nombres' : undefined" @input="emit('editarCampo', 'nombres')" />
              <small v-if="erroresFormulario.nombres" id="error-admin-nombres" class="admin-error">{{ erroresFormulario.nombres }}</small>
            </div>
            <div class="admin-campo">
              <label for="admin-apellidos">Apellidos</label>
              <input id="admin-apellidos" v-model.trim="formulario.apellidos" name="apellidos" type="text" autocomplete="family-name" maxlength="80" required :aria-invalid="Boolean(erroresFormulario.apellidos)" :aria-describedby="erroresFormulario.apellidos ? 'error-admin-apellidos' : undefined" @input="emit('editarCampo', 'apellidos')" />
              <small v-if="erroresFormulario.apellidos" id="error-admin-apellidos" class="admin-error">{{ erroresFormulario.apellidos }}</small>
            </div>
            <div class="admin-campo">
              <label for="admin-correo">Correo electrónico</label>
              <input id="admin-correo" v-model.trim="formulario.correo" name="correo" type="email" autocomplete="email" maxlength="150" required :aria-invalid="Boolean(erroresFormulario.correo)" :aria-describedby="erroresFormulario.correo ? 'error-admin-correo' : undefined" @input="emit('editarCampo', 'correo')" />
              <small v-if="erroresFormulario.correo" id="error-admin-correo" class="admin-error">{{ erroresFormulario.correo }}</small>
            </div>
            <div class="admin-campo">
              <label for="admin-contrasena">Contraseña inicial</label>
              <input id="admin-contrasena" v-model="formulario.contrasenaInicial" name="contrasenaInicial" type="password" autocomplete="new-password" minlength="8" maxlength="32" pattern="[\p{L}\p{N}.-]{8,32}" required :aria-invalid="Boolean(erroresFormulario.contrasenaInicial)" :aria-describedby="erroresFormulario.contrasenaInicial ? 'error-admin-contrasena' : 'ayuda-admin-contrasena'" @input="emit('editarCampo', 'contrasenaInicial')" />
              <small id="ayuda-admin-contrasena" class="admin-ayuda-campo">Entre 8 y 32 caracteres: letras, números, punto o guion.</small>
              <small v-if="erroresFormulario.contrasenaInicial" id="error-admin-contrasena" class="admin-error">{{ erroresFormulario.contrasenaInicial }}</small>
            </div>
            <div class="admin-formulario-acciones">
              <button type="submit" class="admin-boton admin-boton--principal" :disabled="creando">
                {{ creando ? 'Creando…' : 'Crear administrador' }}
              </button>
              <span v-if="creando" role="status" class="admin-ayuda">Esperando confirmación del servidor.</span>
            </div>
          </form>
        </section>

        <section class="admin-seccion" aria-labelledby="titulo-listado">
          <div class="admin-seccion-encabezado">
            <div>
              <h2 id="titulo-listado">Cuentas de administrador</h2>
              <p class="admin-ayuda">{{ paginado.totalElementos }} cuenta(s) registradas.</p>
            </div>
          </div>
          <div class="admin-tabla-contenedor">
            <table class="admin-tabla">
              <caption class="admin-solo-lectores">Cuentas de administrador disponibles</caption>
              <thead>
                <tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Acciones</th></tr>
              </thead>
              <tbody>
                <tr v-for="administrador in administradores" :key="administrador.idUsuario">
                  <td>{{ administrador.nombres }} {{ administrador.apellidos }}</td>
                  <td>{{ administrador.correo }}</td>
                  <td>{{ administrador.rol }}</td>
                  <td class="admin-acciones">
                    <button type="button" class="admin-enlace" :disabled="cargandoDetalle" :aria-label="'Ver detalle de ' + administrador.nombres + ' ' + administrador.apellidos" @click="emit('verDetalle', administrador.idUsuario)">Ver detalle</button>
                    <button
                      v-if="administrador.idUsuario !== idUsuarioActual"
                      type="button"
                      class="admin-enlace admin-enlace--peligro"
                      :id="'desactivar-admin-' + administrador.idUsuario"
                      :aria-expanded="idEnConfirmacion === administrador.idUsuario"
                      :aria-controls="'confirmacion-admin-' + administrador.idUsuario"
                      :aria-label="'Desactivar cuenta de ' + administrador.nombres + ' ' + administrador.apellidos"
                      :disabled="desactivandoId !== null"
                      @click="alternarConfirmacion(administrador.idUsuario)"
                    >
                      {{ desactivandoId === administrador.idUsuario ? 'Desactivando…' : 'Desactivar' }}
                    </button>
                    <div
                      v-show="idEnConfirmacion === administrador.idUsuario"
                      :id="'confirmacion-admin-' + administrador.idUsuario"
                      class="admin-confirmacion"
                      role="group"
                      :aria-label="'Confirmar desactivación de ' + administrador.nombres + ' ' + administrador.apellidos"
                    >
                      <p>La cuenta se desactivará y sus datos se anonimizarán. No se borrarán físicamente los registros asociados.</p>
                      <button type="button" class="admin-boton admin-boton--peligro" :id="'confirmar-admin-' + administrador.idUsuario" :disabled="desactivandoId !== null" @click="emit('desactivar', administrador.idUsuario); idEnConfirmacion = null">Confirmar desactivación</button>
                      <button type="button" class="admin-enlace" @click="alternarConfirmacion(administrador.idUsuario)">Cancelar</button>
                    </div>
                  </td>
                </tr>
                <tr v-if="administradores.length === 0">
                  <td colspan="4" class="admin-vacio">No hay cuentas de administrador para mostrar.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <nav v-if="totalPaginas > 1" class="admin-paginacion" aria-label="Paginación de administradores">
            <button type="button" class="admin-boton admin-boton--secundario" :disabled="cargando || pagina <= 0" @click="emit('recargar', pagina - 1)">Anterior</button>
            <span>Página {{ pagina + 1 }} de {{ totalPaginas }}</span>
            <button type="button" class="admin-boton admin-boton--secundario" :disabled="cargando || pagina >= totalPaginas - 1" @click="emit('recargar', pagina + 1)">Siguiente</button>
          </nav>
        </section>

        <section v-if="cargandoDetalle" class="admin-seccion" role="status">Cargando detalle…</section>
        <section v-else-if="detalle" class="admin-seccion" aria-labelledby="titulo-detalle">
          <h2 id="titulo-detalle">Detalle de la cuenta</h2>
          <dl class="admin-detalle">
            <div><dt>Nombres</dt><dd>{{ detalle.nombres }}</dd></div>
            <div><dt>Apellidos</dt><dd>{{ detalle.apellidos }}</dd></div>
            <div><dt>Correo</dt><dd>{{ detalle.correo }}</dd></div>
            <div><dt>Rol</dt><dd>{{ detalle.rol }}</dd></div>
            <div><dt>Nivel</dt><dd>{{ detalle.nivel ?? 'No aplica' }}</dd></div>
          </dl>
        </section>
      </template>
    </section>
  </main>
</template>

<style scoped>
.administracion-cuentas { min-height: calc(100vh - 4rem); padding: 2rem; background: #d9d9d9; color: #233d5a; }
.admin-panel { width: min(100%, 72rem); margin: 0 auto; padding: 2rem; border-radius: 1rem; background: #fff; box-shadow: 0 0.5rem 1.5rem rgb(24 45 75 / 12%); }
.admin-encabezado, .admin-seccion-encabezado { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.admin-etiqueta { margin: 0 0 .6rem; color: #005be7; font-size: .8rem; font-weight: 700; }
h1, h2, p { margin-top: 0; }
h1 { margin-bottom: .5rem; color: #17375e; font-size: clamp(1.6rem, 3vw, 2.2rem); }
h2 { margin-bottom: .75rem; color: #17375e; font-size: 1.25rem; }
.admin-descripcion, .admin-ayuda, .admin-ayuda-campo { color: #52657b; }
.admin-seccion { margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid #dce3ed; }
.admin-formulario { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
.admin-campo { display: flex; flex-direction: column; gap: .4rem; }
.admin-campo label { font-weight: 600; }
.admin-campo input { min-height: 2.75rem; padding: .65rem .75rem; border: 1px solid #aab8c9; border-radius: .35rem; color: #233d5a; font: inherit; }
.admin-campo input:focus-visible, button:focus-visible { outline: 3px solid #77aaff; outline-offset: 2px; }
.admin-formulario-acciones { grid-column: 1 / -1; display: flex; align-items: center; gap: 1rem; }
.admin-boton { min-height: 2.6rem; padding: .55rem 1rem; border: 1px solid transparent; border-radius: .4rem; font: inherit; font-weight: 600; cursor: pointer; }
.admin-boton:disabled, .admin-enlace:disabled { cursor: not-allowed; opacity: .6; }
.admin-boton--principal { background: #005be7; color: white; }
.admin-boton--secundario { border-color: #005be7; background: white; color: #005be7; }
.admin-boton--peligro { background: #a3212c; color: white; }
.admin-tabla-contenedor { overflow-x: auto; }
.admin-tabla { width: 100%; border-collapse: collapse; text-align: left; }
.admin-tabla th, .admin-tabla td { padding: .8rem .65rem; border-bottom: 1px solid #dce3ed; vertical-align: top; }
.admin-tabla th { color: #17375e; }
.admin-acciones { min-width: 12rem; }
.admin-enlace { margin: 0 .6rem .4rem 0; padding: 0; border: 0; background: transparent; color: #005be7; font: inherit; text-decoration: underline; cursor: pointer; }
.admin-enlace--peligro { color: #a3212c; }
.admin-confirmacion { max-width: 26rem; margin-top: .5rem; padding: .75rem; border: 1px solid #d8a0a4; border-radius: .5rem; background: #fff8f8; }
.admin-confirmacion p { margin-bottom: .75rem; }
.admin-paginacion { display: flex; align-items: center; justify-content: center; gap: 1rem; margin-top: 1rem; }
.admin-detalle { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem 1.5rem; }
.admin-detalle div { padding-bottom: .5rem; border-bottom: 1px solid #e1e7ef; }
.admin-detalle dt { color: #52657b; font-size: .9rem; }
.admin-detalle dd { margin: .25rem 0 0; font-weight: 600; overflow-wrap: anywhere; }
.admin-vacio, .admin-estado { padding: 1rem; text-align: center; }
.admin-aviso, .admin-mensaje { margin-top: 1rem; padding: .85rem 1rem; border-radius: .5rem; }
.admin-aviso, .admin-mensaje--error { border: 1px solid #b92c37; background: #fff2f2; color: #7c1720; }
.admin-mensaje--exito { border: 1px solid #21804b; background: #effaf3; color: #185b36; }
.admin-error { color: #a3212c; }
.admin-solo-lectores { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }
@media (max-width: 700px) {
  .administracion-cuentas { padding: 1rem; }
  .admin-panel { padding: 1.25rem; }
  .admin-encabezado { flex-direction: column; }
  .admin-formulario, .admin-detalle { grid-template-columns: 1fr; }
  .admin-paginacion { flex-wrap: wrap; }
}
</style>
