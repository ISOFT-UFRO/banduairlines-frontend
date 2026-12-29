<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import CabeceraPerfil from '../../components/cuentas/CabeceraPerfil.vue'
import { solicitarConSesion } from '../../services/cuentas/inicioSesionService'
import { crearServicioPagos, type ResumenBoleta } from '../../services/cuentas/historialPagosService'
import { ErrorApi } from '../../services/cuentas/httpClient'

const api = crearServicioPagos(solicitarConSesion)
const inicial = { desde: '', hasta: '', codigoReserva: '' }
const filtros = ref({ ...inicial })
let aplicados = { ...inicial }
const resultado = ref<Awaited<ReturnType<typeof api.historial>>>()
const detalle = ref<Awaited<ReturnType<typeof api.detalle>>>()
const boleta = ref<Awaited<ReturnType<typeof api.boleta>>>()
const seleccion = ref<ResumenBoleta>()
const modal = ref<HTMLDialogElement>()
const ocupado = ref(false)
const error = ref('')
const validacion = ref('')
let activo = true
const moneda = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })
const fecha = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' })

function mensaje(e: unknown, accion: string) {
  if (e instanceof ErrorApi) {
    if (e.status === 403) return 'No tienes permiso para consultar estos pagos.'
    if (e.status === 401) return 'Tu sesión venció. Vuelve a iniciar sesión.'
    if (e.status === 400) return 'Revisa las fechas y el código de reserva.'
  }
  return 'No pudimos ' + accion + '. Inténtalo de nuevo.'
}

async function cargar(pagina = 0) {
  if (ocupado.value) return
  ocupado.value = true
  error.value = ''
  try {
    resultado.value = await api.historial(aplicados, pagina)
  } catch (e) {
    resultado.value = undefined
    error.value = mensaje(e, 'cargar el historial')
  } finally {
    ocupado.value = false
  }
}

function buscar() {
  const { desde, hasta } = filtros.value
  validacion.value = desde && hasta && desde > hasta ? 'La fecha inicial debe ser anterior o igual a la final.' : ''
  if (validacion.value) return
  aplicados = { ...filtros.value }
  void cargar()
}

async function abrir(fila: ResumenBoleta, accion: 'detalle' | 'boleta' | 'pdf') {
  if (ocupado.value) return
  ocupado.value = true
  error.value = ''
  seleccion.value = fila
  detalle.value = undefined
  boleta.value = undefined
  try {
    if (accion === 'pdf') {
      const archivo = await api.pdf(fila.boletaId)
      if (!activo) return
      const enlace = document.createElement('a')
      enlace.href = URL.createObjectURL(archivo)
      enlace.download = 'boleta-' + fila.numeroBoleta + '.pdf'
      enlace.click()
      setTimeout(() => URL.revokeObjectURL(enlace.href), 1000)
      return
    }
    if (accion === 'detalle') detalle.value = await api.detalle(fila.boletaId)
    else boleta.value = await api.boleta(fila.boletaId)
    modal.value?.showModal()
  } catch (e) {
    error.value = mensaje(e, accion === 'pdf' ? 'descargar el PDF' : 'consultar la información del pago')
  } finally {
    ocupado.value = false
  }
}

onMounted(() => cargar())
onUnmounted(() => { activo = false })
</script>

<template>
  <main class="historial">
    <CabeceraPerfil />
    <section aria-label="Pagos" :aria-busy="ocupado">
      <h2>Historial de pagos</h2>
      <p>Consulta los pagos confirmados de las reservas asociadas a tu cuenta.</p>
      <form @submit.prevent="buscar">
        <label>Código de reserva<input v-model="filtros.codigoReserva" placeholder="Ej. ABC123" /></label>
        <label>Desde<input v-model="filtros.desde" type="date" /></label>
        <label>Hasta<input v-model="filtros.hasta" type="date" /></label>
        <button class="principal" :disabled="ocupado">Buscar</button>
        <button type="button" :disabled="ocupado" @click="filtros = { ...inicial }; buscar()">Limpiar</button>
      </form>
      <small>Los filtros usan fechas UTC. Las horas de pago se muestran en tu horario local.</small>
      <p v-if="validacion" role="alert">{{ validacion }}</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-if="ocupado" role="status">Procesando solicitud…</p>
      <template v-if="resultado">
        <p v-if="!resultado.contenido.length" role="status">
          {{ aplicados.desde || aplicados.hasta || aplicados.codigoReserva ? 'No hay pagos con estos filtros.' : 'Aún no registras pagos.' }}
        </p>
        <template v-else>
          <table aria-label="Pagos confirmados">
            <thead><tr><th>N.º de boleta</th><th>Fecha de pago</th><th>Reserva</th><th>Monto (CLP)</th><th>Acciones</th></tr></thead>
            <tbody>
              <tr v-for="fila in resultado.contenido" :key="fila.boletaId">
                <td data-label="Boleta">{{ fila.numeroBoleta }}</td>
                <td data-label="Fecha de pago">{{ fecha.format(new Date(fila.fechaEmision)) }}</td>
                <td data-label="Reserva">{{ fila.codigoReserva }}</td>
                <td data-label="Monto (CLP)"><strong>{{ moneda.format(fila.totalCLP) }}</strong></td>
                <td><div class="acciones">
                  <button :disabled="ocupado" @click="abrir(fila, 'detalle')">Ver detalle</button>
                  <button :disabled="ocupado" @click="abrir(fila, 'boleta')">Ver boleta</button>
                  <button :disabled="ocupado" @click="abrir(fila, 'pdf')">Descargar PDF</button>
                </div></td>
              </tr>
            </tbody>
          </table>
          <nav aria-label="Páginas de pagos">
            <span>{{ resultado.totalElementos }} {{ resultado.totalElementos === 1 ? 'pago' : 'pagos' }}</span>
            <button :disabled="ocupado || !resultado.pagina" @click="cargar(resultado.pagina - 1)">Anterior</button>
            <span>{{ resultado.pagina + 1 }} de {{ resultado.totalPaginas }}</span>
            <button :disabled="ocupado || resultado.pagina + 1 >= resultado.totalPaginas" @click="cargar(resultado.pagina + 1)">Siguiente</button>
          </nav>
        </template>
      </template>
    </section>
    <dialog ref="modal" aria-labelledby="titulo-pago">
      <template v-if="seleccion">
        <h2 id="titulo-pago">{{ detalle ? 'Detalle del pago' : 'Boleta' }} · N.º {{ seleccion.numeroBoleta }}</h2>
        <p>Reserva {{ seleccion.codigoReserva }} · {{ fecha.format(new Date(seleccion.fechaEmision)) }}</p>
        <template v-if="detalle">
          <p>Estado: {{ detalle.estado }}</p>
          <p>Medio de pago: {{ detalle.medioPago?.nombre || 'No informado' }}
            <span v-if="detalle.medioPago?.ultimosDigitos"> •••• {{ detalle.medioPago.ultimosDigitos }}</span>
          </p>
          <p v-if="detalle.ordenFlow">Orden Flow: {{ detalle.ordenFlow }}</p>
        </template>
        <template v-if="boleta">
          <p>Receptor: {{ boleta.receptor }}</p>
          <p>Pasajeros: {{ boleta.pasajeros.join(', ') }}</p>
          <p v-for="(linea, i) in boleta.lineas" :key="i">{{ linea.concepto }} · {{ linea.descripcion }} — {{ moneda.format(linea.montoCLP) }}</p>
          <p v-if="boleta.descuentoCLP">Descuento: {{ moneda.format(boleta.descuentoCLP) }}</p>
        </template>
        <p><strong>Total pagado: {{ moneda.format(seleccion.totalCLP) }} CLP</strong></p>
        <button class="principal" @click="modal?.close()">Cerrar</button>
      </template>
    </dialog>
  </main>
</template>

<style scoped>
.historial { box-sizing: border-box; max-width: 1450px; margin: auto; padding: 38px clamp(16px, 5vw, 86px) 60px; color: var(--color-text-primary); font-family: var(--font-family-base); font-size: var(--font-size-base); line-height: var(--line-height-normal); text-align: left; }
.cabecera-perfil { margin-bottom: 24px; }
section h2 { font-size: var(--font-size-lg); margin: 0; }
p { margin: 10px 0 18px; }
section, dialog { padding: clamp(16px, 2vw, 30px); background: var(--color-bg-surface); border: none; border-radius: 14px; color: inherit; }
dialog { margin: auto; width: min(460px, 80vw); overflow-wrap: anywhere; }
dialog::backdrop { background: var(--color-bg-overlay); }
form, nav, .acciones { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; }
label { display: grid; gap: 6px; flex: 1 1 150px; min-width: 0; font-size: var(--font-size-sm); }
input, button { font: inherit; color: inherit; background: var(--color-bg-surface); padding: 9px 12px; border: 1px solid var(--color-border-strong); border-radius: 7px; min-width: 0; }
button { color: var(--color-primary); font-size: var(--font-size-sm); border-color: var(--color-primary); cursor: pointer; }
button:hover:enabled, .principal { background: var(--color-primary); color: var(--color-text-inverse); }
button:disabled { opacity: .5; cursor: default; }
small { display: block; margin: 10px 0 22px; color: var(--color-text-secondary); }
[role=alert] { color: var(--color-danger); }
table { width: 100%; border-collapse: collapse; font-size: var(--font-size-sm); }
th, td { padding: 12px 8px; text-align: left; border-bottom: 1px solid var(--color-border); }
th { background: var(--color-primary-soft); }
.acciones { gap: 6px; }
.acciones button { padding: 7px 9px; }
nav { margin-top: 20px; align-items: center; justify-content: flex-end; }
nav span:first-child { margin-right: auto; }
@media (max-width: 850px) {
  thead { display: none; }
  table, tbody, tr { display: block; }
  tr { border-top: 1px solid var(--color-border-strong); padding: 12px 0; }
  td { display: flex; justify-content: space-between; padding: 6px 0; border: none; }
  td[data-label]::before { content: attr(data-label); font-weight: var(--font-weight-semibold); }
  nav { justify-content: center; }
  nav span:first-child { width: 100%; text-align: center; }
}
</style>
