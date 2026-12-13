<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { TarjetaEmbarque } from '../services/tarjetasService'

const props = defineProps<{ tarjeta: TarjetaEmbarque }>()

const raiz = ref<HTMLElement | null>(null)
const emitida = ref('')

const fecha = computed(() => props.tarjeta.fecha_salida.split('-').reverse().join('/'))

const hora = (valor: string) => valor.slice(0, 5)

const dosDigitos = (n: number) => String(n).padStart(2, '0')

// La fecha se guarda se realiza al momento de la descarga
function fechaEmision(ahora: Date): string {
  const dia = `${dosDigitos(ahora.getDate())}/${dosDigitos(ahora.getMonth() + 1)}/${ahora.getFullYear()}`
  return `${dia} · ${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}`
}

// Nombre al descargar
function nombreArchivo(): string {
  const limpio = (texto: string) =>
    texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]/g, '')
  const { codigo_pnr, nombre, apellido } = props.tarjeta
  return `tarjeta-embarque-${codigo_pnr}-${limpio(nombre).charAt(0)}${limpio(apellido)}`
}

// Formato de documento, simplemente se corta la parte que importa al momento de descargar.
async function imprimir() {
  const elemento = raiz.value
  if (!elemento) return

  emitida.value = fechaEmision(new Date())
  await nextTick()

  const copia = elemento.cloneNode(true) as HTMLElement
  copia.removeAttribute('id')
  copia.classList.add('imprimiendo')
  document.body.appendChild(copia)

  const tituloOriginal = document.title
  const limpiar = () => {
    copia.remove()
    document.documentElement.classList.remove('checkin-imprimiendo')
    document.title = tituloOriginal
  }

  document.documentElement.classList.add('checkin-imprimiendo')
  document.title = nombreArchivo()
  window.addEventListener('afterprint', limpiar, { once: true })
  window.print()
}
</script>

<template>
  <div ref="raiz" class="documento">
    <header class="doc-encabezado solo-impresion">
      <div>
        <!-- (Placeholder opcional) El logo podria ser cambiado si es que se agrega uno -->
        <p class="doc-logo">BANDUAIRLINES</p>
        <p class="doc-titulo">Tarjeta de embarque</p>
      </div>
      <div class="doc-meta">
        <p class="doc-reserva">Reserva: {{ tarjeta.codigo_pnr }}</p>
        <p>Emitida el {{ emitida }}</p>
      </div>
    </header>

    <article class="tarjeta">
      <header class="cabecera">
        <div class="avatar" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
            <circle cx="12" cy="8.5" r="3.5" />
            <path d="M5 19.5c1.3-3.3 3.9-5 7-5s5.7 1.7 7 5" />
          </svg>
        </div>
        <div class="pasajero">
          <h2 class="nombre"><span>Nombre:</span> {{ tarjeta.nombre }}</h2>
          <p class="apellido"><span>Apellido:</span> {{ tarjeta.apellido }}</p>
        </div>
        <button type="button" class="icono-boton" aria-label="Imprimir tarjeta de embarque" title="Imprimir / guardar como PDF" @click="imprimir">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />
          </svg>
        </button>
      </header>

      <div class="cuerpo">
        <div class="datos">
          <section class="panel">
            <h3 class="panel-titulo">Tramo</h3>
            <dl class="grilla">
              <div>
                <dt>Origen</dt>
                <dd>{{ tarjeta.pais_origen }}</dd>
              </div>
              <div>
                <dt>Destino</dt>
                <dd>{{ tarjeta.pais_destino }}</dd>
              </div>
              <div class="fila-completa">
                <dt>Código aerolínea</dt>
                <dd>{{ tarjeta.codigo_aerolinea }}</dd>
              </div>
            </dl>
          </section>

          <section class="panel">
            <h3 class="panel-titulo">Embarque</h3>
            <dl class="grilla">
              <div>
                <dt>Fecha</dt>
                <dd>{{ fecha }}</dd>
              </div>
              <div>
                <dt>En sala</dt>
                <dd>{{ hora(tarjeta.hora_sala) }}</dd>
              </div>
              <div>
                <dt>Cierre embarque</dt>
                <dd>{{ hora(tarjeta.hora_cierre_embarque) }}</dd>
              </div>
              <div>
                <dt>Puerta</dt>
                <dd>{{ tarjeta.puerta }}</dd>
              </div>
              <div>
                <dt>Asiento</dt>
                <dd>{{ tarjeta.asiento ?? '—' }}</dd>
              </div>
            </dl>
          </section>
        </div>

        <section class="codigo">
          <!-- PLACEHOLDER: QR ilustrativo, no escaneable. Reemplazar por un QR real generado con numero_ticket. -->
          <div class="qr" role="img" aria-label="Código QR pendiente">
            <svg viewBox="0 0 21 21" width="100%" height="100%" shape-rendering="crispEdges" aria-hidden="true">
              <path fill="currentColor" d="M0 0h7v7H0zM14 0h7v7h-7zM0 14h7v7H0z" />
              <path fill="#fff" d="M1 1h5v5H1zM15 1h5v5h-5zM1 15h5v5H1z" />
              <path fill="currentColor" d="M2 2h3v3H2zM16 2h3v3h-3zM2 16h3v3H2z" />
              <path fill="currentColor" d="M8 0h2v2H8zM11 1h2v3h-2zM8 4h3v2H8zM9 8h3v2H9zM0 8h2v2H0zM3 9h3v2H3zM13 8h2v3h-2zM16 8h3v2h-3zM19 11h2v2h-2zM8 12h2v3H8zM11 12h3v2h-3zM15 13h2v3h-2zM8 17h3v2H8zM12 16h2v2h-2zM18 15h3v2h-3zM12 19h4v2h-4zM17 18h2v3h-2z" />
            </svg>
          </div>
          <p class="codigo-reserva">{{ tarjeta.codigo_pnr }}</p>
          <p class="numero-ticket">{{ tarjeta.numero_ticket }}</p>
        </section>
      </div>
    </article>

    <!-- Solo en la versión impresa / PDF -->
    <section class="antes-de-viajar solo-impresion">
      <h3>Antes de viajar</h3>
      <ul>
        <li>Presenta esta tarjeta (impresa o en tu celular) junto a tu documento de identidad.</li>
        <li>
          Dirígete a la sala de embarque antes de las {{ hora(tarjeta.hora_sala) }}. El embarque
          cierra a las {{ hora(tarjeta.hora_cierre_embarque) }}.
        </li>
        <li>Revisa el estado de tu vuelo en la sección Estado de Vuelo.</li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.tarjeta {
  --azul-oscuro: #0b2559;
  --azul: #005ae0;
  --gris-panel: #b7c9df;

  overflow: hidden;
  background: #fff;
  border-radius: 8px;
  text-align: left;
  color: #1a1a1a;
}

.cabecera {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  background: var(--gris-panel);
}

.avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #fff;
  color: var(--azul-oscuro);
}

.pasajero {
  flex: 1;
  min-width: 0;
}

.nombre {
  margin: 0;
  font-size: 15px;
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: normal;
  color: var(--azul-oscuro);
}

.nombre span,
.apellido span {
  font-weight: 700;
}

.apellido {
  margin: 1px 0 0;
  font-size: 9px;
  color: var(--azul-oscuro);
}

.icono-boton {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--azul);
  border-radius: 6px;
  background: #fff;
  color: var(--azul);
  cursor: pointer;
}

.icono-boton:hover {
  background: #eef3fb;
}

.icono-boton:focus-visible {
  outline: 2px solid var(--azul);
  outline-offset: 2px;
}

.cuerpo {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding: 10px 12px 12px;
}

.datos {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.panel {
  padding: 10px 12px;
  border: 1px solid #e3e3e3;
  border-left: 3px solid var(--gris-panel);
  border-radius: 4px;
}

.panel-titulo {
  margin: 0 0 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--azul-oscuro);
}

.grilla {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px 12px;
  margin: 0;
}

.fila-completa {
  grid-column: 1 / -1;
}

dt {
  font-size: 8px;
  font-weight: 700;
  color: var(--azul-oscuro);
}

dd {
  margin: 2px 0 0;
  font-size: 10px;
}

.codigo {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10px;
  border-radius: 4px;
  background: #d9d9d9;
}

.qr {
  box-sizing: border-box;
  width: 124px;
  height: 124px;
  padding: 8px;
  background: #fff;
  color: #111;
}

.codigo-reserva {
  margin: 6px 0 0;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: var(--azul-oscuro);
}

.numero-ticket {
  margin: 2px 0 0;
  font-size: 8px;
  color: #1a1a1a;
}

@media (max-width: 640px) {
  .cuerpo {
    grid-template-columns: 1fr;
  }
}

/* Impresion */
.solo-impresion {
  display: none;
}

.doc-encabezado {
  justify-content: space-between;
  align-items: flex-end;
  gap: 16px;
  padding-bottom: 12px;
  margin-bottom: 18px;
  border-bottom: 1.5px solid #1a1a1a;
}

.doc-encabezado p {
  margin: 0;
}

.doc-logo {
  font-size: 13px;
  font-style: italic;
  font-weight: 800;
  color: #1f2a8a;
}

.doc-encabezado .doc-titulo {
  margin-top: 10px;
  font-size: 14px;
  color: #0b2559;
}

.doc-meta {
  font-size: 9px;
  text-align: right;
  color: #1a1a1a;
}

.doc-encabezado .doc-reserva {
  margin-bottom: 2px;
  font-weight: 700;
  color: #0b2559;
}

.antes-de-viajar {
  margin-top: 14px;
  padding: 10px 14px;
  border: 1px solid #e3e3e3;
  border-left: 3px solid #b7c9df;
  border-radius: 4px;
}

.antes-de-viajar h3 {
  margin: 0 0 6px;
  font-size: 10px;
  font-weight: 700;
  color: #0b2559;
}

.antes-de-viajar ul {
  margin: 0;
  padding-left: 12px;
  font-size: 9px;
  line-height: 1.6;
}


.documento.imprimiendo {
  display: none;
}

@media print {
  :global(html.checkin-imprimiendo body > :not(.imprimiendo)) {
    display: none !important;
  }

  .documento.imprimiendo {
    display: block;
    box-sizing: border-box;
    width: 100%;
    padding: 24px 32px;
    background: #fff;
    font-family: Inter, system-ui, 'Segoe UI', Roboto, sans-serif;
    line-height: 1.3;
    letter-spacing: normal;
    text-align: left;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }

  .documento.imprimiendo .doc-encabezado {
    display: flex;
  }

  .documento.imprimiendo .antes-de-viajar {
    display: block;
  }

  .documento.imprimiendo .tarjeta {
    border: 1px solid #b7c9df;
  }

  .documento.imprimiendo .icono-boton {
    display: none;
  }
}
</style>
