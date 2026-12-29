<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import FooterGlobal from '../../core/FooterGlobal.vue'
import NavbarGlobal from '../../core/NavbarGlobal.vue'
import { listarPasajerosInvitado } from '../../services/checkin/invitadoCheckinService'
import '../../styles/checkin.css'

const router = useRouter()
const pnr = ref('')
const apellidos = ref('')
const cargando = ref(false)
const error = ref<string | null>(null)

async function buscarPasajeros(): Promise<void> {
  const pnrLimpio = pnr.value.trim().toUpperCase()
  const apellidosLimpios = apellidos.value.trim()
  error.value = null

  if (!pnrLimpio || !apellidosLimpios) {
    error.value = 'Ingresa el PNR y los apellidos del titular de la reserva.'
    return
  }
  if (cargando.value) return

  cargando.value = true
  try {
    await listarPasajerosInvitado(pnrLimpio, apellidosLimpios)
    await router.push({
      name: 'checkin-invitado-pasajeros',
      query: { pnr: pnrLimpio, apellidos: apellidosLimpios },
    })
  } catch (errorRecibido: unknown) {
    error.value =
      errorRecibido instanceof Error
        ? errorRecibido.message
        : 'No pudimos buscar la reserva. Intenta nuevamente.'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="checkin-marco">
    <NavbarGlobal />
    <main class="checkin-modulo invitado-formulario">
      <form class="tarjeta-invitado" novalidate @submit.prevent="buscarPasajeros">
        <p class="tarjeta-invitado__marca">BANDUAIRLINES · CHECK IN</p>
        <h1 class="tarjeta-invitado__titulo">Check In</h1>
        <p class="tarjeta-invitado__descripcion">Ingresa los datos de tu reserva</p>

        <p v-if="error" class="tarjeta-invitado__error" role="alert">{{ error }}</p>

        <div class="tarjeta-invitado__campos">
          <label class="tarjeta-invitado__campo">
            <span>PNR</span>
            <input
              v-model="pnr"
              type="text"
              autocomplete="off"
              maxlength="12"
              placeholder="X7K2QP"
              :disabled="cargando"
              required
            />
          </label>
          <label class="tarjeta-invitado__campo">
            <span>Apellidos Titular</span>
            <input
              v-model="apellidos"
              type="text"
              autocomplete="family-name"
              placeholder="Morales"
              :disabled="cargando"
              required
            />
          </label>
        </div>

        <div class="tarjeta-invitado__acciones">
          <button type="submit" :disabled="cargando">
            {{ cargando ? 'Buscando...' : 'Check In' }}
          </button>
        </div>
      </form>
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

.invitado-formulario {
  display: flex;
  flex: 1;
  min-height: 0;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  background: var(--color-bg-muted);
}

.tarjeta-invitado {
  box-sizing: border-box;
  width: min(100%, 412px);
  padding: 22px 23px 24px;
  border-radius: 9px;
  background: var(--color-bg-surface);
  color: var(--color-text-primary);
}

.tarjeta-invitado__marca {
  margin: 0 0 8px;
  color: var(--color-primary);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.tarjeta-invitado__titulo {
  margin: 0 0 7px;
  color: var(--color-text-primary);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.tarjeta-invitado__descripcion {
  margin: 0 0 10px;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.tarjeta-invitado__error {
  margin: 0 0 10px;
  padding: 8px;
  border: 1px solid var(--color-danger);
  border-radius: 5px;
  color: var(--color-danger);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.tarjeta-invitado__campos {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}

.tarjeta-invitado__campo {
  display: block;
  min-width: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
}

.tarjeta-invitado__campo input {
  box-sizing: border-box;
  width: 100%;
  margin-top: 3px;
  padding: 6px 4px 5px;
  border: 0;
  border-bottom: 1px solid var(--color-border);
  border-radius: 0;
  background: transparent;
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-regular);
}

.tarjeta-invitado__campo input::placeholder {
  color: var(--color-text-placeholder);
}

.tarjeta-invitado__campo input:focus {
  border-bottom-color: var(--color-border-focus);
  outline: none;
}

.tarjeta-invitado__acciones {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.tarjeta-invitado__acciones button {
  padding: 6px 11px;
  border: 0;
  border-radius: 6px;
  background: var(--color-primary);
  color: var(--color-text-inverse);
  font: inherit;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  cursor: pointer;
}

.tarjeta-invitado__acciones button:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.tarjeta-invitado__acciones button:disabled {
  cursor: wait;
  opacity: 0.7;
}

@media (max-width: 420px) {
  .tarjeta-invitado {
    padding: 20px;
  }

  .tarjeta-invitado__campos {
    grid-template-columns: 1fr;
    gap: 10px;
  }
}
</style>
