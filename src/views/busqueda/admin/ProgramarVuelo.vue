<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CabeceraAdminVuelos from '../../../components/busqueda/CabeceraAdminVuelos.vue'
import FormularioProgramacion from '../../../components/busqueda/FormularioProgramacion.vue'
import type { CapacidadCabinaItem, VueloProgramado } from '../../../types/busqueda/programacion'
import { etiquetaCabina } from '../../../utils/busqueda/tarifas'

const router = useRouter()
const volver = () => router.push('/administracion')
const creado = ref<{ vuelo: VueloProgramado, cabinas: CapacidadCabinaItem[] }>()
const reinicio = ref(0)

function otro() {
  creado.value = undefined
  reinicio.value++
}
</script>

<template>
  <section class="pv-pagina">
    <CabeceraAdminVuelos
      titulo="Programar vuelo"
      subtitulo="Define el código, la ruta, la aeronave, los horarios y las clases de cabina disponibles."
    />

    <div v-if="creado" class="pv-exito" role="status">
      <h2>Vuelo {{ creado.vuelo.codigoVuelo }} programado</h2>
      <dl>
        <div><dt>Ruta</dt><dd>{{ creado.vuelo.origenCodigoIata }} → {{ creado.vuelo.destinoCodigoIata }}</dd></div>
        <div><dt>Aeronave</dt><dd>{{ creado.vuelo.aeronaveMatricula }} · {{ creado.vuelo.aeronaveModelo }}</dd></div>
        <div><dt>Salida</dt><dd>{{ creado.vuelo.salidaProgramada.replace('T', ' ').slice(0, 16) }}</dd></div>
        <div><dt>Llegada</dt><dd>{{ creado.vuelo.llegadaProgramada.replace('T', ' ').slice(0, 16) }}</dd></div>
        <div><dt>Duración</dt><dd>{{ creado.vuelo.duracionMinutos }} min</dd></div>
        <div>
          <dt>Cabinas habilitadas</dt>
          <dd>
            {{ creado.cabinas.filter(c => c.capacidad > 0).map(c => etiquetaCabina(c.claseCabina) + ' (' + c.capacidad + ')').join(' · ') }}
          </dd>
        </div>
      </dl>
      <div class="pv-acciones">
        <button type="button" class="pv-boton-borde" @click="volver()">Volver</button>
        <button type="button" class="pv-boton" @click="otro">Programar otro vuelo</button>
      </div>
    </div>

    <div v-else class="pv-tarjeta">
      <FormularioProgramacion :key="reinicio" @guardado="creado = $event" @cancelar="volver()" />
    </div>
  </section>
</template>

<style scoped>
.pv-pagina { width: min(720px, calc(100% - 32px)); margin: 32px auto 64px; display: grid; gap: 20px; text-align: left; color: #142647; }
.pv-pagina h1 { margin: 0; font-size: 1.4rem; }
.pv-pagina header p { margin: 6px 0 0; font-size: .85rem; color: #51607d; }
.pv-tarjeta, .pv-exito { background: #fff; border: 1px solid #dfe7f3; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgb(20 38 71 / .06); }
.pv-exito { display: grid; gap: 16px; border-color: #b8e0cb; }
.pv-exito h2 { margin: 0; font-size: 1.1rem; color: #137350; }
.pv-exito dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin: 0; }
.pv-exito dt { font-size: .7rem; color: #51607d; }
.pv-exito dd { margin: 2px 0 0; font-weight: 700; font-size: .9rem; }
.pv-acciones { display: flex; justify-content: flex-end; gap: 12px; }
.pv-boton { min-height: 42px; padding: 0 22px; border: 0; border-radius: 8px; background: #1452cc; color: #fff; font-weight: 720; }
.pv-boton-borde { min-height: 42px; padding: 0 18px; border: 1.5px solid #1452cc; border-radius: 8px; background: #fff; color: #1452cc; font-weight: 720; }
</style>
