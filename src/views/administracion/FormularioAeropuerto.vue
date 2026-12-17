<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { usarDatosAdministracion } from '../../composables/administracion/usarDatosAdministracion'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import { guardarAeropuerto, obtenerAeropuerto, type DatosAeropuerto } from '../../services/administracion/aeropuertos'
import { validarId } from '../../services/administracion/tarifas'
import line from '../../assets/administracion/linea-campo-doble.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const router = useRouter()
const route = useRoute()
const editing = route.name === 'admin-aeropuerto-editar'
const id = editing ? validarId(route.params.id) : undefined
const form = reactive<DatosAeropuerto>({ codigoIata: '', nombre: '', ciudad: '', pais: '', zonaHoraria: 'America/Santiago' })
const baseline = ref(JSON.stringify(form))
const { data: airport, loading, error: loadError, refresh } = usarDatosAdministracion(signal => id ? obtenerAeropuerto(id, signal) : undefined)
const zones = computed(() => [...new Set([form.zonaHoraria, ...Intl.supportedValuesOf('timeZone')])].filter(Boolean).sort())
const saving = ref(false)
const saved = ref(false)
const error = ref('')
const disabled = computed(() => !sesionAdministracion.value || saving.value || (editing && !airport.value))
const dirty = computed(() => !saved.value && JSON.stringify(form) !== baseline.value)

watch(airport, value => {
  if (!value) return
  Object.assign(form, {
    codigoIata: value.codigoIata, nombre: value.nombre, ciudad: value.ciudad,
    pais: value.pais ?? '', zonaHoraria: value.zonaHoraria ?? '',
  })
  baseline.value = JSON.stringify(form)
})

async function submit() {
  if (disabled.value || saved.value) return
  const entrada: DatosAeropuerto = {
    codigoIata: form.codigoIata.trim().toUpperCase(),
    nombre: form.nombre.trim(),
    ciudad: form.ciudad.trim(),
    pais: form.pais.trim(),
    zonaHoraria: form.zonaHoraria,
  }
  if (!/^[A-Z]{3}$/.test(entrada.codigoIata) || !entrada.nombre || !entrada.ciudad || !entrada.pais) {
    error.value = 'Completa los datos del aeropuerto e ingresa un código IATA de tres letras.'
    return
  }

  saving.value = true
  error.value = ''
  let code: string
  try {
    const airport = await guardarAeropuerto(entrada, id)
    code = airport.codigoIata
    saved.value = true
  } catch (cause) {
    error.value = mensajeError(cause)
    return
  } finally {
    saving.value = false
  }
  await router.push({ name: 'admin-aeropuertos', query: { registrado: code } })
}
</script>

<template>
  <EncabezadoPagina :title="editing ? 'Editar aeropuerto' : 'Registrar aeropuerto'"
    :subtitle="editing ? 'El código IATA no se puede cambiar si el aeropuerto tiene rutas asociadas.' : 'Agrega un aeropuerto al catálogo de rutas.'" />
  <form class="admin-card admin-route-form admin-consultation" :aria-busy="saving" @input="error = ''" @submit.prevent="submit">
    <h2>Datos del aeropuerto</h2>
    <div class="admin-form-grid admin-form-grid-pair">
      <CampoAdministracion label="Código IATA *" :line-asset="line">
        <input v-model="form.codigoIata" placeholder="Ej. SCL" maxlength="3" pattern="[A-Za-z]{3}" :disabled="disabled" required>
      </CampoAdministracion>
      <CampoAdministracion label="Nombre *" :line-asset="line">
        <input v-model="form.nombre" placeholder="Nombre oficial" maxlength="120" :disabled="disabled" required>
      </CampoAdministracion>
    </div>
    <div class="admin-form-grid admin-form-grid-pair">
      <CampoAdministracion label="Ciudad *" :line-asset="line">
        <input v-model="form.ciudad" placeholder="Ej. Santiago" maxlength="80" :disabled="disabled" required>
      </CampoAdministracion>
      <CampoAdministracion label="País *" :line-asset="line">
        <input v-model="form.pais" placeholder="Ej. Chile" maxlength="60" :disabled="disabled" required>
      </CampoAdministracion>
    </div>
    <div class="admin-form-grid admin-form-grid-pair">
      <CampoAdministracion label="Zona horaria *" arrow :line-asset="line">
        <select v-model="form.zonaHoraria" :disabled="disabled" required>
          <option v-for="zone in zones" :key="zone" :value="zone">{{ zone }}</option>
        </select>
      </CampoAdministracion>
    </div>
    <EstadoFormulario :loading="loading" :error="loadError" @request-login="emit('request-login')" @retry="refresh" />
    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-aeropuertos' }">Cancelar</RouterLink>
      <button type="submit" class="admin-button primary" :disabled="disabled">{{ saving ? 'Guardando…' : editing ? 'Guardar cambios' : 'Guardar aeropuerto' }}</button>
    </div>
  </form>
  <DialogoCambiosSinGuardar :dirty="dirty" :saving="saving" />
</template>
