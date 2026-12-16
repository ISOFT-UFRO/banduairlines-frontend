<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import EstadoFormulario from '../../components/administracion/EstadoFormulario.vue'
import EncabezadoPagina from '../../components/administracion/EncabezadoPagina.vue'
import DialogoCambiosSinGuardar from '../../components/administracion/DialogoCambiosSinGuardar.vue'
import { sesionAdministracion, mensajeError } from '../../services/administracion/api'
import { crearAeropuerto, type DatosAeropuerto } from '../../services/administracion/aeropuertos'
import line from '../../assets/administracion/linea-campo-doble.svg'

const emit = defineEmits<{ 'request-login': [] }>()
const router = useRouter()
const form = reactive<DatosAeropuerto>({ codigoIata: '', nombre: '', ciudad: '', pais: '' })
const saving = ref(false)
const saved = ref(false)
const error = ref('')
const disabled = computed(() => !sesionAdministracion.value || saving.value)
const dirty = computed(() => !saved.value && Object.values(form).some(value => value.trim()))

async function submit() {
  if (disabled.value || saved.value) return
  const entrada: DatosAeropuerto = {
    codigoIata: form.codigoIata.trim().toUpperCase(),
    nombre: form.nombre.trim(),
    ciudad: form.ciudad.trim(),
    pais: form.pais.trim(),
  }
  if (!/^[A-Z]{3}$/.test(entrada.codigoIata) || !entrada.nombre || !entrada.ciudad || !entrada.pais) {
    error.value = 'Completa los datos del aeropuerto e ingresa un código IATA de tres letras.'
    return
  }

  saving.value = true
  error.value = ''
  let code: string
  try {
    const airport = await crearAeropuerto(entrada)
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
  <EncabezadoPagina title="Registrar aeropuerto" subtitle="Agrega un aeropuerto al catálogo de rutas." />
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
    <EstadoFormulario v-if="!sesionAdministracion" @request-login="emit('request-login')" />
    <p v-if="error" class="admin-error" role="alert">{{ error }}</p>
    <div class="admin-actions">
      <RouterLink class="admin-button" :to="{ name: 'admin-aeropuertos' }">Cancelar</RouterLink>
      <button type="submit" class="admin-button primary" :disabled="disabled">{{ saving ? 'Guardando…' : 'Guardar aeropuerto' }}</button>
    </div>
  </form>
  <DialogoCambiosSinGuardar :dirty="dirty" :saving="saving" />
</template>
