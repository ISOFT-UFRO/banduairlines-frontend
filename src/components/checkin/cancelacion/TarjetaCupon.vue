<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { PORCENTAJE_DESCUENTO_CUPON } from '../../../constants/checkin/cancelacion'
import BotonAccion from '../base/BotonAccion.vue'

const props = withDefaults(
  defineProps<{
    codigo: string
    encabezado: string
    detalle: string
    porcentaje?: number
    copiable?: boolean
  }>(),
  {
    porcentaje: PORCENTAJE_DESCUENTO_CUPON,
    copiable: false,
  },
)

const estadoCopia = ref<'inicial' | 'copiado' | 'error'>('inicial')
let temporizador: ReturnType<typeof setTimeout> | undefined

async function copiar() {
  try {
    await navigator.clipboard.writeText(props.codigo)
    estadoCopia.value = 'copiado'
  } catch {
    estadoCopia.value = 'error'
  }
  clearTimeout(temporizador)
  temporizador = setTimeout(() => (estadoCopia.value = 'inicial'), 2000)
}

onBeforeUnmount(() => clearTimeout(temporizador))
</script>

<template>
  <article class="cupon">
    <div class="cupon__descuento" aria-hidden="true">
      <span class="cupon__porcentaje">{{ porcentaje }}%</span>
      <span class="cupon__dcto">DCTO.</span>
    </div>
    <span class="cupon__separador" aria-hidden="true" />
    <div class="cupon__texto">
      <span class="cupon__encabezado">{{ encabezado }}</span>
      <span class="cupon__codigo">{{ codigo }}</span>
      <span class="cupon__detalle">{{ detalle }}</span>
    </div>
    <BotonAccion v-if="copiable" variante="texto" class="cupon__copiar" @click="copiar">
      <span aria-live="polite">
        {{ estadoCopia === 'copiado' ? 'Copiado' : estadoCopia === 'error' ? 'No se pudo copiar' : 'Copiar' }}
      </span>
      <span class="visualmente-oculto">código {{ codigo }}</span>
    </BotonAccion>
  </article>
</template>

<style scoped>
.cupon {
  display: flex;
  align-items: center;
  gap: 18px;
  min-height: 96px;
  padding: 16px 20px;
  border: 1px solid var(--color-exito);
  border-radius: var(--radio-cupon);
  background: var(--color-exito-suave);
}

.cupon__descuento {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 80px;
  flex-shrink: 0;
  color: var(--color-exito);
  font-weight: 700;
}

.cupon__porcentaje {
  font-size: 24px;
  line-height: 34px;
}

.cupon__dcto {
  font-size: 11px;
  line-height: 15px;
}

.cupon__separador {
  align-self: stretch;
  width: 1px;
  margin: 6px 0;
  background: rgba(30, 158, 90, 0.4);
}

.cupon__texto {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.cupon__encabezado {
  font-size: 12px;
  font-weight: 500;
  line-height: 17px;
  color: var(--color-texto-secundario);
}

.cupon__codigo {
  font-size: 17px;
  font-weight: 700;
  line-height: 24px;
  letter-spacing: 0.02em;
  color: var(--color-navy);
  overflow-wrap: anywhere;
}

.cupon__detalle {
  font-size: 12px;
  line-height: 17px;
  color: var(--color-texto-secundario);
}

.cupon__copiar {
  flex-shrink: 0;
}

.visualmente-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
