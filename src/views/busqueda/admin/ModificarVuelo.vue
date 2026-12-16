<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import BuscadorVuelosAdmin from '../../../components/busqueda/BuscadorVuelosAdmin.vue'
import CabeceraAdminVuelos from '../../../components/busqueda/CabeceraAdminVuelos.vue'
import FormularioProgramacion from '../../../components/busqueda/FormularioProgramacion.vue'
import type { BorradorProgramacion, CapacidadCabinaItem, VueloEncontrado, VueloProgramado } from '../../../types/busqueda/programacion'
import { etiquetaCabina } from '../../../utils/busqueda/tarifas'

const router = useRouter()
const volver = () => router.push('/administracion')

const elegido = ref<VueloEncontrado>()
const guardado = ref<{ vuelo: VueloProgramado, cabinas: CapacidadCabinaItem[] }>()

const inicial = computed<BorradorProgramacion | undefined>(() => elegido.value && ({
  codigoVuelo: elegido.value.codigoVuelo,
  rutaId: '',
  aeronaveId: '',
  salida: elegido.value.salidaProgramada.slice(0, 16),
  llegada: elegido.value.llegadaProgramada.slice(0, 16),
}))

const hora = (valor: string) => valor.replace('T', ' ').slice(0, 16)
</script>

<template>
  <section class="mv-pagina">
    <CabeceraAdminVuelos
      titulo="Modificar vuelo"
      subtitulo="Busca el vuelo por ruta y fecha, elígelo y actualiza su programación y clases de cabina."
    />

    <div v-if="guardado" class="mv-tarjeta mv-exito" role="status">
      <h2>Vuelo {{ guardado.vuelo.codigoVuelo }} actualizado</h2>
      <p>
        {{ guardado.vuelo.origenCodigoIata }} → {{ guardado.vuelo.destinoCodigoIata }}
        · {{ hora(guardado.vuelo.salidaProgramada) }} – {{ hora(guardado.vuelo.llegadaProgramada) }}
        · {{ guardado.vuelo.aeronaveMatricula }}
      </p>
      <p>
        Cabinas:
        {{ guardado.cabinas.filter(c => c.capacidad > 0).map(c => etiquetaCabina(c.claseCabina) + ' (' + c.capacidad + ')').join(' · ') }}
      </p>
      <div class="mv-acciones">
        <button type="button" class="mv-boton-borde" @click="volver()">Volver</button>
        <button type="button" class="mv-boton" @click="guardado = undefined; elegido = undefined">Modificar otro vuelo</button>
      </div>
    </div>

    <div v-else-if="elegido" class="mv-tarjeta">
      <p class="mv-aviso">Editando {{ elegido.codigoVuelo }} ({{ elegido.origen.codigoIata }} → {{ elegido.destino.codigoIata }}). Vuelve a indicar la aeronave: la búsqueda no la informa.</p>
      <FormularioProgramacion :vuelo-id="elegido.id" :inicial="inicial"
        :ruta-iata="{ origen: elegido.origen.codigoIata, destino: elegido.destino.codigoIata }"
        @guardado="guardado = $event" @cancelar="elegido = undefined" />
    </div>

    <BuscadorVuelosAdmin v-else texto-accion="Modificar" @seleccionar="elegido = $event" />
  </section>
</template>

<style scoped>
.mv-pagina { width: min(720px, calc(100% - 32px)); margin: 32px auto 64px; display: grid; gap: 20px; text-align: left; color: #142647; }
.mv-tarjeta { background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgb(20 38 71 / .06); display: grid; gap: 16px; }
.mv-exito { border-color: #b8e0cb; }
.mv-exito h2 { margin: 0; font-size: 1.1rem; color: #137350; }
.mv-exito p, .mv-aviso { margin: 0; font-size: .85rem; color: #51607d; }
.mv-acciones { display: flex; justify-content: flex-end; gap: 12px; }
.mv-boton { min-height: 42px; padding: 0 22px; border: 0; border-radius: 8px; background: #1452cc; color: #fff; font-weight: 720; }
.mv-boton-borde { min-height: 38px; padding: 0 18px; border: 1.5px solid #1452cc; border-radius: 8px; background: #fff; color: #1452cc; font-weight: 720; }
</style>
