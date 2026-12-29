<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import PasajerosNav, { type PasajeroNav } from '../../components/checkin/PasajerosNav.vue'
import SinTarjetas from '../../components/checkin/SinTarjetas.vue'
import TarjetaEmbarqueCard from '../../components/checkin/TarjetaEmbarqueCard.vue'
import { obtenerReserva } from '../../services/checkin/reservaGuardada'
import { obtenerToken, SesionRequeridaError } from '../../services/checkin/sesion'
import { listarTarjetas, listarTarjetasInvitado, type TarjetaEmbarque } from '../../services/checkin/tarjetasService'
import '../../styles/checkin.css'

const route = useRoute()

const tarjetas = ref<TarjetaEmbarque[]>([])
const cargando = ref(false)
const error = ref<string | null>(null)
const sesionExpirada = ref(false)

// Tras iniciar sesión, Cuentas devuelve al usuario a esta misma pantalla.
const inicioSesion = computed(() => ({ path: '/cuentas/inicio-sesion', query: { redirect: route.fullPath } }))
const pasajeroActivo = ref<string | null>(null)

const codigo = computed(() => String(route.params.codigo ?? '').toUpperCase())

const volver = { name: 'checkin-reservas' }

const ruta = computed(() => {
  const primera = [...tarjetas.value].sort((a, b) =>
    `${a.fecha_salida} ${a.hora_sala}`.localeCompare(`${b.fecha_salida} ${b.hora_sala}`),
  )[0]
  return primera ? `${primera.ciudad_origen} → ${primera.ciudad_destino}` : null
})

//ID's por nombre y apellido (Solo es para el orden)
const idPasajero = (t: TarjetaEmbarque) => `${t.nombre} ${t.apellido}`
const idElemento = (t: TarjetaEmbarque) => `tarjeta-${t.numero_ticket}`

const pasajeros = computed<PasajeroNav[]>(() => {
  const vistos = new Map<string, PasajeroNav>()
  for (const t of tarjetas.value) {
    const id = idPasajero(t)
    if (!vistos.has(id)) vistos.set(id, { id, nombre: id })
  }
  return [...vistos.values()]
})

function irAPasajero(id: string) {
  pasajeroActivo.value = id
  const primera = tarjetas.value.find((t) => idPasajero(t) === id)
  if (primera) {
    document.getElementById(idElemento(primera))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// Sin sesión, el invitado solo puede ver la reserva que encontró en el formulario (PNR + correo)
function consultarTarjetas(codigoPnr: string): Promise<TarjetaEmbarque[]> {
  if (obtenerToken()) {
    return listarTarjetas(codigoPnr)
  }
  const guardada = obtenerReserva()
  if (guardada?.codigo_pnr !== codigoPnr) {
    return Promise.resolve([])
  }
  return listarTarjetasInvitado({ codigo_pnr: codigoPnr, correo_electronico: guardada.correo })
}

async function cargarTarjetas(codigoPnr: string) {
  error.value = null
  sesionExpirada.value = false
  cargando.value = true
  try {
    tarjetas.value = await consultarTarjetas(codigoPnr)
    pasajeroActivo.value = pasajeros.value[0]?.id ?? null
  } catch (e) {
    tarjetas.value = []
    sesionExpirada.value = e instanceof SesionRequeridaError
    error.value = sesionExpirada.value
      ? 'Tu sesión expiró. Inicia sesión nuevamente para ver tus tarjetas de embarque.'
      : 'No pudimos cargar tus tarjetas de embarque. Intenta nuevamente más tarde.'
  } finally {
    cargando.value = false
  }
}

watch(codigo, cargarTarjetas, { immediate: true })
</script>

<template>
  <div class="checkin-marco">
    <NavbarGlobal />
    <main class="pagina">
      <div class="contenido">
        <header class="encabezado-pagina">
          <RouterLink :to="volver" class="enlace-volver">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            Volver a Mis reservas
          </RouterLink>
          <h1 class="titulo">Mis tarjetas de embarque</h1>
          <p class="subtitulo">
            Reserva {{ codigo }}<template v-if="ruta"> · {{ ruta }}</template>
          </p>
        </header>

        <p v-if="cargando" class="mensaje">Cargando tarjetas de embarque...</p>
        <div v-else-if="error" class="mensaje mensaje-error" role="alert">
          <p>{{ error }}</p>
          <RouterLink v-if="sesionExpirada" :to="inicioSesion" class="boton-sesion">Iniciar sesión</RouterLink>
        </div>
        <SinTarjetas v-else-if="tarjetas.length === 0" :volver="volver" />
        <div v-else class="disposicion">
          <div class="lista">
            <TarjetaEmbarqueCard
              v-for="tarjeta in tarjetas"
              :id="idElemento(tarjeta)"
              :key="tarjeta.numero_ticket"
              :tarjeta="tarjeta"
            />
          </div>
          <aside class="lateral">
            <PasajerosNav :pasajeros="pasajeros" :activo="pasajeroActivo" @seleccionar="irAPasajero" />
          </aside>
        </div>
      </div>
    </main>
    <FooterGlobal />
  </div>
</template>

<style scoped>
.checkin-marco {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: var(--color-bg-muted);
}

.pagina {
  box-sizing: border-box;
  flex: 1;
  min-height: 0;
  padding: 32px 16px 48px;
  background: var(--color-bg-muted);
  font-family: var(--font-family-base);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-normal);
}

.contenido {
  max-width: 820px;
  margin: 0 auto;
  text-align: left;
}

.encabezado-pagina {
  margin-bottom: 16px;
}

.enlace-volver {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--font-size-2xs);
  color: var(--color-primary);
  text-decoration: none;
}

.enlace-volver:hover {
  text-decoration: underline;
}

.titulo {
  margin: 4px 0 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  letter-spacing: var(--letter-spacing-tight);
  color: var(--color-text-primary);
}

.subtitulo {
  margin: 4px 0 0;
  font-size: var(--font-size-sm);
  color: var(--color-secondary);
}

.mensaje {
  margin: 0;
  padding: 16px;
  border-radius: 8px;
  background: var(--color-bg-surface);
  font-size: var(--font-size-xs);
  color: var(--color-text-primary);
}

.mensaje-error {
  border: 1px solid var(--color-danger);
  color: var(--color-danger);
}

.mensaje-error p {
  margin: 0;
}

.boton-sesion {
  display: inline-block;
  margin-top: 12px;
  padding: 6px 12px;
  border-radius: 5px;
  background: var(--color-primary);
  font-size: var(--font-size-2xs);
  color: var(--color-text-inverse);
  text-decoration: none;
}

.boton-sesion:hover {
  background: var(--color-primary-hover);
}

.boton-sesion:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 2px;
}

.disposicion {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 16px;
  align-items: start;
}

.lista {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.lista > * {
  scroll-margin-top: 16px;
}

.lateral {
  position: sticky;
  top: 16px;
}

@media (max-width: 760px) {
  .disposicion {
    grid-template-columns: 1fr;
  }

  .lateral {
    display: none;
  }
}
</style>
