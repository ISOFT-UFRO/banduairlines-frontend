<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import InterruptorAdministracion from '../../components/administracion/InterruptorAdministracion.vue'
import FormularioCatalogo from '../../components/administracion/FormularioCatalogo.vue'
import { packs } from '../../services/administracion/catalogos'
import { consultaContextoTarifa, validarId, type Pack, type DatosPack } from '../../services/administracion/tarifas'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const router = useRouter()
const id = validarId(route.params.id)
const context = computed(() => consultaContextoTarifa(route.query))
const form = reactive({
  nombre: '',
  descripcion: '',
  incluyeSeleccionAsiento: false,
  incluyeEmbarquePrioritario: false,
  permiteCambios: false,
})
const multiplier = ref<number | ''>(1)

function draft(): DatosPack {
  return {
    ...form,
    nombre: form.nombre.trim(),
    descripcion: form.descripcion.trim() || null,
    multiplicadorMillas: multiplier.value === '' ? Number.NaN : multiplier.value,
  }
}

function hydrate(pack: Pack) {
  form.nombre = pack.nombre
  form.descripcion = pack.descripcion ?? ''
  form.incluyeSeleccionAsiento = pack.incluyeSeleccionAsiento
  form.incluyeEmbarquePrioritario = pack.incluyeEmbarquePrioritario
  form.permiteCambios = pack.permiteCambios
  multiplier.value = pack.multiplicadorMillas
}

function validate(input: DatosPack) {
  if (!input.nombre) return 'Ingresa el nombre del pack.'
  if (!/^\d(?:\.\d{1,2})?$/.test(String(input.multiplicadorMillas))) {
    return 'Ingresa un multiplicador entre 0 y 9,99 con hasta dos decimales.'
  }
  return ''
}
</script>

<template>
  <FormularioCatalogo :catalog="packs" resource="packs" :title="id ? 'Editar pack' : 'Crear pack'"
    subtitle="Define los beneficios del pack tarifario." section="Datos del pack"
    active-label="Pack activo" save-label="Guardar pack" :draft="draft" :hydrate="hydrate"
    :validate="validate" :return-query="context" @request-login="emit('request-login')">
    <template #default="{ disabled }">
      <div class="admin-form-grid admin-form-grid-pair">
        <CampoAdministracion label="Nombre *" kind="pair">
          <input v-model="form.nombre" maxlength="30" :disabled="disabled" required>
        </CampoAdministracion>
        <CampoAdministracion label="Multiplicador de millas *" kind="pair">
          <input v-model.number="multiplier" type="number" min="0" max="9.99" step="0.01" :disabled="disabled" required>
        </CampoAdministracion>
      </div>
      <CampoAdministracion label="Descripción" class="pack-description-field">
        <textarea v-model="form.descripcion" class="pack-description" maxlength="255" rows="2" :disabled="disabled"></textarea>
      </CampoAdministracion>
      <div class="admin-row-actions admin-toolbar-wrap">
        <InterruptorAdministracion v-model="form.incluyeSeleccionAsiento" label="Incluye selección de asiento" :disabled="disabled" />
        <InterruptorAdministracion v-model="form.incluyeEmbarquePrioritario" label="Incluye embarque prioritario" :disabled="disabled" />
        <InterruptorAdministracion v-model="form.permiteCambios" label="Permite cambios" :disabled="disabled" />
      </div>
    </template>
    <template v-if="id" #guidance>
      <p class="admin-list-note">Los cambios se aplican a todas las tarifas que usan este pack.</p>
      <RouterLink v-if="router.hasRoute('admin-equipaje')" class="admin-related-link" :to="{ name: 'admin-equipaje', query: { pack: id, configurar: '1' } }">Configurar equipaje</RouterLink>
    </template>
  </FormularioCatalogo>
</template>

<style scoped>
.pack-description {
  display: block;
  width: 100%;
  padding: 8px 10px;
  resize: vertical;
  border: 0;
  border-bottom: 1px solid var(--admin-border);
  background: transparent;
  color: var(--admin-text);
  font-family: var(--font-family-base);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-regular);
  line-height: var(--line-height-normal);
}
.pack-description-field :deep(.admin-field-line) { display: none; }
</style>
