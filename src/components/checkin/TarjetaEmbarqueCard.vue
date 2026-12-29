<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from 'vue'
import type { TarjetaEmbarque } from '../../services/checkin/tarjetasService'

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

// Deshace la impresión en curso. Se llama en afterprint y también al desmontar, porque si el
// componente desaparece antes, html.checkin-imprimiendo ocultaría el resto de la app al imprimir.
let limpiarImpresion: (() => void) | null = null

// Formato de documento, simplemente se corta la parte que importa al momento de descargar.
async function imprimir() {
  const elemento = raiz.value
  if (!elemento) return

  limpiarImpresion?.()
  emitida.value = fechaEmision(new Date())
  await nextTick()

  const copia = elemento.cloneNode(true) as HTMLElement
  copia.removeAttribute('id')
  copia.classList.add('imprimiendo')
  document.body.appendChild(copia)

  const tituloOriginal = document.title
  const limpiar = () => {
    window.removeEventListener('afterprint', limpiar)
    copia.remove()
    document.documentElement.classList.remove('checkin-imprimiendo')
    document.title = tituloOriginal
    limpiarImpresion = null
  }
  limpiarImpresion = limpiar

  document.documentElement.classList.add('checkin-imprimiendo')
  document.title = nombreArchivo()
  window.addEventListener('afterprint', limpiar, { once: true })
  window.print()
}

onBeforeUnmount(() => limpiarImpresion?.())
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
          <section class="tarjeta-panel">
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

          <section class="tarjeta-panel">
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
  --azul-oscuro: var(--color-text-primary);
  --azul: var(--color-primary);
  --gris-panel: var(--color-info-border);

  overflow: hidden;
  background: var(--color-bg-surface);
  border-radius: 8px;
  text-align: left;
  color: var(--color-text-primary);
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
  background: var(--color-bg-surface);
  color: var(--azul-oscuro);
}

.pasajero {
  flex: 1;
  min-width: 0;
}

.nombre {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-regular);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--azul-oscuro);
}

.nombre span,
.apellido span {
  font-weight: var(--font-weight-bold);
}

.apellido {
  margin: 1px 0 0;
  font-size: var(--font-size-2xs);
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
  background: var(--color-bg-surface);
  color: var(--azul);
  cursor: pointer;
}

.icono-boton:hover {
  background: var(--color-primary-soft);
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

.tarjeta-panel {
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--gris-panel);
  border-radius: 4px;
}

.panel-titulo {
  margin: 0 0 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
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
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  color: var(--azul-oscuro);
}

dd {
  margin: 2px 0 0;
  font-size: var(--font-size-2xs);
}

.codigo {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 10px;
  border-radius: 4px;
  background: var(--color-bg-muted);
}

.codigo-reserva {
  margin: 0;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-wide);
  color: var(--azul-oscuro);
}

.numero-ticket {
  margin: 2px 0 0;
  font-size: var(--font-size-2xs);
  color: var(--color-text-primary);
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
  border-bottom: 1.5px solid var(--color-text-primary);
}

.doc-encabezado p {
  margin: 0;
}

.doc-logo {
  font-size: var(--font-size-sm);
  font-style: italic;
  font-weight: var(--font-weight-bold);
  color: var(--color-secondary);
}

.doc-encabezado .doc-titulo {
  margin-top: 10px;
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.doc-meta {
  font-size: var(--font-size-2xs);
  text-align: right;
  color: var(--color-text-primary);
}

.doc-encabezado .doc-reserva {
  margin-bottom: 2px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.antes-de-viajar {
  margin-top: 14px;
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-info-border);
  border-radius: 4px;
}

.antes-de-viajar h3 {
  margin: 0 0 6px;
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.antes-de-viajar ul {
  margin: 0;
  padding-left: 12px;
  font-size: var(--font-size-2xs);
  line-height: var(--line-height-relaxed);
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
    background: var(--color-bg-surface);
    font-family: var(--font-family-base);
    line-height: var(--line-height-tight);
    letter-spacing: var(--letter-spacing-normal);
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
    border: 1px solid var(--color-info-border);
  }

  .documento.imprimiendo .icono-boton {
    display: none;
  }
}
</style>
