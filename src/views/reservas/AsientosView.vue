<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { ErrorApi } from '../../services/reservas/httpClient'
import { reservaApi } from '../../services/reservas/reservaApi'
import MapaAsientosVista from '../../components/reservas/MapaAsientos.vue'
import PasosReserva from '../../components/reservas/PasosReserva.vue'
import ResumenViaje from '../../components/reservas/ResumenViaje.vue'
import { hrefPaso, usarNavegacion } from '../../composables/reservas/navegacion'
import { useReservaStore } from '../../composables/reservas/reserva'
import type { AsientoMapa, MapaAsientos } from '../../types/reservas/reserva'
import { sonContiguos } from '../../utils/reservas/asientos'
import { formatearPeso, iniciales } from '../../utils/reservas/formato'

const reserva = useReservaStore()
const { irAPaso } = usarNavegacion()

const mapas = ref<Record<number, MapaAsientos>>({})
const tramoActivo = ref<number>(0)
const cargando = ref(true)
const errorCarga = ref('')
const errorAccion = ref('')
const guardando = ref(false)
const avisoLiberados = ref('')
const activo = ref(0)

const mapa = computed(() => mapas.value[tramoActivo.value] ?? null)
const tramoSeleccionado = computed(() => reserva.tramos.find((t) => t.tramoId === tramoActivo.value))

async function cargarMapa(tramoId: number) {
  if (reserva.reservaId === null) return
  mapas.value[tramoId] = await reservaApi.obtenerMapa(reserva.reservaId, tramoId, reserva.compraToken)
}

async function iniciar() {
  cargando.value = true
  errorCarga.value = ''
  try {
    // Trae el estado real (asientos ya elegidos, tiempo restante) antes de pintar el mapa.
    await reserva.refrescar()
    // Al reintentar se mantiene el tramo que se estaba viendo.
    if (!tramoSeleccionado.value) tramoActivo.value = reserva.tramos[0]?.tramoId ?? 0
    await cargarMapa(tramoActivo.value)
    const sinAsiento = reserva.pasajeros.findIndex(
      (p) => p.tipo !== 'BEBE' && !p.asientos[tramoActivo.value],
    )
    activo.value = sinAsiento === -1 ? reserva.pasajeros.findIndex((p) => p.tipo !== 'BEBE') : sinAsiento
  } catch (causa) {
    errorCarga.value =
      causa instanceof ErrorApi ? causa.message : 'No pudimos cargar el mapa de asientos.'
  } finally {
    cargando.value = false
  }
}

onMounted(iniciar)

async function cambiarTramo(tramoId: number) {
  tramoActivo.value = tramoId
  avisoLiberados.value = ''
  errorCarga.value = ''
  if (!mapas.value[tramoId]) {
    cargando.value = true
    try {
      await cargarMapa(tramoId)
    } catch (causa) {
      // Si mientras tanto volvió a otro tramo, su mapa sigue sirviendo.
      if (tramoActivo.value === tramoId) {
        errorCarga.value = causa instanceof ErrorApi ? causa.message : 'No pudimos cargar el mapa.'
      }
    } finally {
      cargando.value = false
    }
  }
}

// ---- Estado derivado -----------------------------------------------------------------------

const pasajeroActivo = computed(() => reserva.pasajeros[activo.value])

const adultoResponsable = computed(() => {
  const p = pasajeroActivo.value
  if (!p || p.tipo !== 'NINO') return null
  const indice = reserva.indiceDe(p.refResponsable)
  const adulto = reserva.pasajeros[indice]
  return adulto ? { indice, pasajero: adulto } : null
})

const asientoDelAdulto = computed(
  () => adultoResponsable.value?.pasajero.asientos[tramoActivo.value] ?? null,
)

const bloqueado = computed(() => pasajeroActivo.value?.tipo === 'NINO' && !asientoDelAdulto.value)

function contiguos(a: string, b: string): boolean {
  return mapa.value !== null && sonContiguos(a, b, mapa.value)
}

/** Para un niño: los asientos libres pegados al grupo de su adulto (el adulto y sus otros niños). */
const permitidos = computed<Set<string> | null>(() => {
  const p = pasajeroActivo.value
  const delAdulto = asientoDelAdulto.value
  if (!p || p.tipo !== 'NINO' || !delAdulto || !mapa.value) return null
  const grupo = [
    delAdulto,
    ...reserva.pasajeros
      .filter((o, i) => i !== activo.value && o.tipo === 'NINO' && o.refResponsable === p.refResponsable)
      .flatMap((o) => (o.asientos[tramoActivo.value] ? [o.asientos[tramoActivo.value] as string] : [])),
  ]
  const libres = mapa.value.filas
    .flatMap((f) => f.asientos)
    .filter((a) => a.estado !== 'NO_DISPONIBLE')
    .filter((a) => grupo.some((g) => contiguos(g, a.codigo)))
  return new Set(libres.map((a) => a.codigo))
})

const pasajerosConAsiento = computed(() =>
  reserva.pasajeros.flatMap((p, indice) => (p.tipo === 'BEBE' ? [] : [{ p, indice }])),
)

const hayBebes = computed(() => reserva.pasajeros.some((p) => p.tipo === 'BEBE'))

const todosConAsiento = computed(() =>
  reserva.pasajeros.every(
    (p) => p.tipo === 'BEBE' || reserva.tramos.every((t) => Boolean(p.asientos[t.tramoId])),
  ),
)

const precios = computed(() => {
  const asientos = mapa.value?.filas.flatMap((f) => f.asientos).filter((a) => a.estado !== 'NO_DISPONIBLE') ?? []
  const estandar = asientos.find((a) => a.categoria === 'ESTANDAR')
  const preferente = asientos.find((a) => a.categoria === 'PREFERENTE')
  // Solo las filas de la cabina comprada: las preferentes de otra cabina no se pueden elegir.
  const filas = (mapa.value?.filas ?? [])
    .filter((f) => f.cabina === mapa.value?.cabina && f.asientos.some((a) => a.categoria === 'PREFERENTE'))
    .map((f) => f.numero)
  const desde = Math.min(...filas)
  const hasta = Math.max(...filas)
  return {
    estandar: estandar && !estandar.incluidoEnPack ? formatearPeso(estandar.precioCLP) : 'sin costo',
    preferente: preferente ? (preferente.incluidoEnPack ? 'sin costo' : formatearPeso(preferente.precioCLP)) : '',
    filasPreferentes: filas.length === 0 ? '' : desde === hasta ? `fila ${desde}` : `filas ${desde}–${hasta}`,
  }
})

function subtitulo(indice: number): string {
  const p = reserva.pasajeros[indice]
  if (!p) return ''
  const asiento = p.asientos[tramoActivo.value]
  if (asiento) return `Asiento ${asiento} · Cambiar`
  if (indice === activo.value) return 'Eligiendo ahora'
  if (p.tipo === 'NINO') {
    const adulto = reserva.indiceDe(p.refResponsable)
    return adulto >= 0 ? `Menor · a cargo de ${reserva.nombreCorto(adulto).split(' ')[0]}` : 'Menor'
  }
  return 'Sin asiento'
}

// ---- Acciones ------------------------------------------------------------------------------

function siguienteSinAsiento(desde: number): number {
  const total = reserva.pasajeros.length
  for (let paso = 1; paso <= total; paso++) {
    const j = (desde + paso) % total
    const p = reserva.pasajeros[j]
    if (p && p.tipo !== 'BEBE' && !p.asientos[tramoActivo.value]) return j
  }
  return desde
}

async function aplicar(asiento: AsientoMapa | null) {
  guardando.value = true
  errorAccion.value = ''
  avisoLiberados.value = ''
  try {
    const liberados = await reserva.elegirAsiento(activo.value, tramoActivo.value, asiento, contiguos)
    if (liberados.length > 0) {
      const nombres = liberados.map((i) => reserva.nombreCorto(i)).join(' y ')
      avisoLiberados.value = asiento
        ? `Cambiaste el asiento de ${reserva.nombreCorto(activo.value)}: ${nombres} quedó sin asiento y debe elegir uno a su lado.`
        : `${nombres} quedó sin asiento porque ya no hay un asiento de su adulto responsable.`
      if (asiento) activo.value = liberados[0] ?? activo.value
    } else if (asiento) {
      activo.value = siguienteSinAsiento(activo.value)
    }
  } catch (causa) {
    if (!(causa instanceof ErrorApi)) throw causa
    errorAccion.value = causa.message
    // Pudo ocuparse el asiento o cambiar algo en el servidor: refrescamos el mapa y el estado.
    try {
      await reserva.refrescar()
      await cargarMapa(tramoActivo.value)
    } catch {
      // Se muestra el error original.
    }
  } finally {
    guardando.value = false
  }
}

function continuar() {
  reserva.marcarAsientosListos()
  irAPaso('equipaje')
}
</script>

<template>
  <div class="fondo-flujo">
    <div v-if="reserva.reserva" class="flujo">
      <PasosReserva :actual="2" />

      <div class="flujo-columnas">
        <section>
          <h1 class="flujo-titulo">Elige tus asientos</h1>
          <p class="flujo-subtitulo">
            <template v-if="tramoSeleccionado">
              Vuelo {{ tramoSeleccionado.codigoVuelo }} · {{ tramoSeleccionado.origen }} →
              {{ tramoSeleccionado.destino }}.
            </template>
            Selecciona un pasajero y luego su asiento.
            <template v-if="hayBebes">Los bebés viajan en brazos y no ocupan asiento.</template>
          </p>

          <div v-if="reserva.tramos.length > 1" class="tramos" role="tablist" aria-label="Vuelos">
            <button
              v-for="tramo in reserva.tramos"
              :key="tramo.tramoId"
              type="button"
              role="tab"
              class="tramo"
              :class="{ activo: tramo.tramoId === tramoActivo }"
              :aria-selected="tramo.tramoId === tramoActivo"
              @click="cambiarTramo(tramo.tramoId)"
            >
              {{ tramo.codigoVuelo }} · {{ tramo.origen }} → {{ tramo.destino }}
            </button>
          </div>

          <div class="pasajeros" role="group" aria-label="Pasajeros">
            <button
              v-for="{ p, indice } in pasajerosConAsiento"
              :key="p.ref"
              type="button"
              class="chip"
              :class="{ activo: indice === activo }"
              :aria-pressed="indice === activo"
              @click="activo = indice"
            >
              <span class="avatar" aria-hidden="true">{{ iniciales(p.nombres, p.apellidos) }}</span>
              <span class="chip-texto">
                <strong>{{ reserva.nombreCorto(indice) }}</strong>
                <small>{{ subtitulo(indice) }}</small>
              </span>
            </button>
          </div>

          <p v-if="bloqueado && adultoResponsable" class="aviso aviso-alerta" role="status">
            Primero elige el asiento de {{ reserva.nombreDe(adultoResponsable.indice) }}.
            {{ reserva.nombreCorto(activo).split(' ')[0] }} debe sentarse a su lado.
          </p>
          <p v-else-if="permitidos && adultoResponsable" class="aviso aviso-exito" role="status">
            {{ reserva.nombreCorto(activo).split(' ')[0] }} viaja a cargo de
            {{ reserva.nombreDe(adultoResponsable.indice) }} ({{ asientoDelAdulto }}). Solo puedes elegir
            un asiento a su lado.
          </p>
          <p v-if="avisoLiberados" class="aviso aviso-alerta" role="status">{{ avisoLiberados }}</p>
          <p v-if="errorAccion" class="aviso aviso-error" role="alert">{{ errorAccion }}</p>

          <p v-if="cargando" class="estado" role="status">Cargando asientos…</p>
          <div v-else-if="errorCarga" class="aviso aviso-error" role="alert">
            <span>{{ errorCarga }}</span>
            <button type="button" class="enlace-subrayado" @click="iniciar">Reintentar</button>
          </div>

          <div v-else-if="mapa" class="mapa-y-leyenda">
            <MapaAsientosVista
              :mapa="mapa"
              :pasajeros="reserva.pasajeros"
              :tramo-id="tramoActivo"
              :activo="activo"
              :permitidos="permitidos"
              :bloqueado="bloqueado || guardando"
              @elegir="aplicar"
              @quitar="aplicar(null)"
            />

            <div class="lateral">
              <section class="panel-reserva leyenda" aria-labelledby="titulo-leyenda">
                <h2 id="titulo-leyenda">Leyenda</h2>
                <ul>
                  <li><span class="muestra libre" /> Disponible · {{ precios.estandar }}</li>
                  <li v-if="precios.filasPreferentes">
                    <span class="muestra espacio" /> Más espacio, {{ precios.filasPreferentes }} ·
                    {{ precios.preferente }}
                  </li>
                  <li><span class="muestra elegido" /> Seleccionado</li>
                  <li><span class="muestra ocupado" /> No disponible</li>
                  <template v-if="permitidos">
                    <li><span class="muestra permitido" /> Válido para el menor</li>
                    <li><span class="muestra no-permitido" /> No permitido para este pasajero</li>
                  </template>
                </ul>
              </section>

              <p class="aviso aviso-exito retenidos">
                <span aria-hidden="true">✓</span>
                <span>
                  <strong>Tus asientos quedan retenidos</strong><br />
                  Nadie más puede tomarlos mientras el contador siga corriendo.
                </span>
              </p>

              <div class="omitir">
                <strong>¿Prefieres no elegir ahora?</strong>
                <p>Puedes volver a este paso y elegirlo antes de pagar.</p>
                <button type="button" class="enlace-subrayado" :disabled="guardando" @click="continuar">
                  Continuar sin elegir asiento
                </button>
              </div>
            </div>
          </div>

          <div class="acciones-flujo">
            <a :href="hrefPaso('pasajeros')" class="boton-borde">Volver</a>
            <button
              type="button"
              class="boton-azul"
              :disabled="guardando || cargando || !todosConAsiento"
              @click="continuar"
            >
              Continuar a equipaje
            </button>
          </div>
        </section>

        <ResumenViaje />
      </div>
    </div>
  </div>
</template>

<style scoped>
.tramos {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 0.9rem;
}

.tramo {
  padding: 0.4rem 0.9rem;
  border: 1.5px solid transparent;
  border-radius: 999px;
  background: var(--color-bg-surface);
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.tramo.activo {
  border-color: var(--bandu-azul);
  color: var(--bandu-azul);
  font-weight: var(--font-weight-semibold);
}

.pasajeros {
  display: flex;
  gap: 0.6rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.chip {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.45rem 1rem 0.45rem 0.5rem;
  border: 1.5px solid transparent;
  border-radius: 999px;
  background: var(--color-bg-surface);
  cursor: pointer;
  text-align: left;
}

.chip.activo {
  border-color: var(--bandu-azul);
}

.chip:focus-visible,
.tramo:focus-visible {
  outline: 3px solid var(--color-border-focus);
  outline-offset: 2px;
}

.avatar {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--bandu-azul);
  color: var(--color-text-inverse);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-semibold);
}

.chip-texto {
  display: grid;
  line-height: var(--line-height-tight);
}

.chip-texto strong {
  font-size: var(--font-size-xs);
}

.chip-texto small {
  font-size: var(--font-size-2xs);
  color: var(--color-texto-suave);
}

.aviso {
  margin: 0 0 1rem;
}

.estado {
  color: var(--color-texto-suave);
}

.mapa-y-leyenda {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 1.25rem;
  align-items: start;
}

@media (max-width: 720px) {
  .mapa-y-leyenda {
    grid-template-columns: 1fr;
    justify-items: center;
  }
}

.lateral {
  display: grid;
  gap: 1rem;
  align-content: start;
  width: 100%;
}

.leyenda {
  margin: 0;
  padding: 1rem 1.25rem;
}

.leyenda h2 {
  font-size: var(--font-size-sm);
  margin-bottom: 0.6rem;
}

.leyenda ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.5rem;
  font-size: var(--font-size-xs);
}

.leyenda li {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.muestra {
  flex: none;
  width: 18px;
  height: 18px;
  border-radius: 5px;
  border: 1.5px solid var(--color-border-strong);
  background: var(--color-bg-surface);
}

.muestra.espacio {
  border-color: var(--bandu-azul);
}

.muestra.elegido {
  background: var(--bandu-azul);
  border-color: var(--bandu-azul);
}

.muestra.ocupado {
  background: var(--color-bg-muted);
  border-color: var(--color-bg-muted);
}

.muestra.permitido {
  background: var(--bandu-verde-suave);
  border-color: var(--color-success-border);
}

.muestra.no-permitido {
  border-style: dashed;
  border-color: var(--color-text-placeholder);
}

.retenidos {
  margin: 0;
}

.omitir {
  border: 1.5px dashed var(--color-border-strong);
  border-radius: 12px;
  padding: 0.9rem 1rem;
  font-size: var(--font-size-xs);
}

.omitir p {
  margin: 0.2rem 0 0.5rem;
  color: var(--color-texto-suave);
}
</style>
