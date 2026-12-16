<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import CampoAdministracion from '../../components/administracion/CampoAdministracion.vue'
import FormularioCatalogo from '../../components/administracion/FormularioCatalogo.vue'
import { tiposDescuento, promociones, type TipoDescuento, type Promocion, type DatosPromocion } from '../../services/administracion/catalogos'

const emit = defineEmits<{ 'request-login': [] }>()
const route = useRoute()
const readOnly = route.query.ver === '1'
const codigo = ref('')
const tipo = ref<TipoDescuento | ''>('')
const valor = ref<number | ''>('')
const inicio = ref('')
const expiracion = ref('')
const usosMaximos = ref<number | null>(null)
const savedCode = (row: Promocion) => row.codigo

function dateInput(value: string) {
  return value.length === 16 ? value + ':00' : value
}

function draft(): DatosPromocion {
  return {
    codigo: codigo.value.trim(),
    tipoDescuento: tipo.value as TipoDescuento,
    valor: Number(valor.value),
    vigenteDesde: dateInput(inicio.value),
    vigenteHasta: dateInput(expiracion.value),
    usosMaximos: usosMaximos.value,
  }
}

function hydrate(row: Promocion) {
  codigo.value = row.codigo
  tipo.value = row.tipoDescuento
  valor.value = row.valor
  inicio.value = row.vigenteDesde.slice(0, 19)
  expiracion.value = row.vigenteHasta.slice(0, 19)
  usosMaximos.value = row.usosMaximos
}

function validate(input: DatosPromocion): string {
  if (!input.codigo || !input.tipoDescuento) return 'Completa el código y el tipo de descuento.'
  if (!Number.isFinite(input.valor) || input.valor <= 0) return 'El valor del descuento debe ser mayor que cero.'
  if (input.tipoDescuento === 'PORCENTAJE' && input.valor > 100) return 'El descuento porcentual no puede superar el 100 %.'
  if (!input.vigenteDesde || !input.vigenteHasta || input.vigenteDesde >= input.vigenteHasta) {
    return 'La fecha de inicio debe ser anterior a la fecha de expiración.'
  }
  return ''
}
</script>

<template>
  <FormularioCatalogo :catalog="promociones" resource="promociones"
    :title="readOnly ? 'Detalle de promoción' : route.params.id ? 'Editar promoción' : 'Crear promoción'"
    subtitle="Define código, vigencia, tipo y valor del descuento." section="Datos de la promoción"
    active-label="Promoción activa" save-label="Guardar promoción" :draft="draft" :hydrate="hydrate"
    :validate="validate" :read-only="readOnly" :saved-code="savedCode" @request-login="emit('request-login')">
    <template #default="{ disabled }">
      <div class="admin-form-grid">
        <CampoAdministracion label="Código promocional *">
          <input v-model="codigo" type="text" maxlength="30" placeholder="Ej. VUELA20" :disabled="disabled" required>
        </CampoAdministracion>
        <CampoAdministracion label="Tipo de descuento *" arrow>
          <select v-model="tipo" :class="{ placeholder: !tipo }" :disabled="disabled" required>
            <option value="" disabled>Porcentual / Monto fijo</option>
            <option v-for="(label, value) in tiposDescuento" :key="value" :value="value">{{ label }}</option>
          </select>
        </CampoAdministracion>
        <CampoAdministracion label="Valor *">
          <input v-model.number="valor" type="number" min="0.01" step="any" placeholder="20" :disabled="disabled" required>
        </CampoAdministracion>
      </div>
      <div class="admin-form-grid admin-form-grid-pair">
        <CampoAdministracion label="Fecha inicio *" kind="pair">
          <input v-model="inicio" type="datetime-local" step="1" :class="{ placeholder: !inicio }" :disabled="disabled" required>
          <span v-if="!inicio" class="admin-date-placeholder" aria-hidden="true">dd/mm/aaaa hh:mm</span>
        </CampoAdministracion>
        <CampoAdministracion label="Fecha expiración *" kind="pair">
          <input v-model="expiracion" type="datetime-local" step="1" :class="{ placeholder: !expiracion }" :disabled="disabled" required>
          <span v-if="!expiracion" class="admin-date-placeholder" aria-hidden="true">dd/mm/aaaa hh:mm</span>
        </CampoAdministracion>
      </div>
    </template>

    <template #guidance>
      <div class="admin-card admin-catalog-guidance">
        <h2>Validación</h2>
        <p>Si el descuento es porcentual, el valor se interpreta como %. Si es monto fijo, se interpreta en pesos.</p>
      </div>
    </template>
  </FormularioCatalogo>
</template>
