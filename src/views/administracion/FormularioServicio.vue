<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import FormularioCatalogo from '../../components/administracion/FormularioCatalogo.vue'
import { extras, tiposServicio, type Servicio, type DatosServicio, type TipoServicio } from '../../services/administracion/catalogos'

const emit = defineEmits<{ 'request-login': [] }>()
const editing = !!useRoute().params.id
const tipo = ref<TipoServicio>('ASIENTO_PREFERENTE')
const nombre = ref('')
const precio = ref<number | ''>('')
const savedWeight = ref<number | null>(null)
const baggage = computed(() => tipo.value === 'EQUIPAJE_CABINA' || tipo.value === 'EQUIPAJE_BODEGA')

function draft(): DatosServicio {
  return {
    tipo: tipo.value,
    nombre: nombre.value.trim(),
    precio: Number(precio.value),
    pesoKg: baggage.value ? savedWeight.value : null,
  }
}

function hydrate(row: Servicio) {
  tipo.value = row.tipo
  nombre.value = row.nombre
  precio.value = row.precio
  savedWeight.value = row.pesoKg ?? null
}

function validate(input: DatosServicio): string {
  if (!input.nombre) return 'El nombre es obligatorio.'
  if (!Number.isFinite(input.precio) || input.precio <= 0) return 'El precio debe ser mayor que cero.'
  return ''
}
</script>

<template>
  <FormularioCatalogo :catalog="extras" resource="servicios" :title="editing ? 'Editar servicio adicional' : 'Configurar servicio adicional'"
    subtitle="El tipo de servicio es un valor definido por el sistema." section="Datos del servicio"
    active-label="Servicio activo" save-label="Guardar servicio" :draft="draft" :hydrate="hydrate"
    :validate="validate" @request-login="emit('request-login')">
    <template #default="{ disabled }">
      <div class="admin-form-grid admin-form-grid-pair">
        <CampoAdministracion label="Tipo de servicio *" kind="pair" arrow>
          <select v-model="tipo" :disabled="disabled" required>
            <option v-for="(label, value) in tiposServicio" :key="value" :value="value">{{ label }}</option>
          </select>
        </CampoAdministracion>
        <CampoAdministracion label="Precio *" kind="pair">
          <input v-model.number="precio" type="number" min="0.01" step="any" placeholder="$ 12.000" :disabled="disabled" required>
        </CampoAdministracion>
      </div>

      <div class="admin-form-grid admin-form-grid-pair">
        <CampoAdministracion label="Nombre *" kind="pair">
          <input v-model="nombre" maxlength="80" placeholder="Nombre del servicio" :disabled="disabled" required>
        </CampoAdministracion>
      </div>
    </template>
  </FormularioCatalogo>
</template>
