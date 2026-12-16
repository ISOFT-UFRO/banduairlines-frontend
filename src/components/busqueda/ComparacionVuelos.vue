<script setup lang="ts">
import type { OpcionVuelo } from '../../utils/busqueda/tarifas'
import { claveCabina, equipaje, etiquetaCabina, llegada, nombreVuelo } from '../../utils/busqueda/tarifas'
import { duracion, horaLocal, precioClp } from '../../utils/busqueda/formato'
import IconoBusqueda from './IconoBusqueda.vue'

const props = defineProps<{ opciones: OpcionVuelo[] }>()
const emit = defineEmits<{ volver: [], seleccionar: [opcion: OpcionVuelo] }>()

const filas = [
  { titulo: 'Horario', valor: ({ vuelo }) => horaLocal(vuelo.horarioSalida) + ' → ' + llegada(vuelo) },
  { titulo: 'Duración total', valor: ({ vuelo }) => duracion(vuelo.duracionTotalMinutos) },
  { titulo: 'Escalas', valor: ({ vuelo }) => vuelo.cantidadEscalas ? '1 conexión (vía ' + vuelo.aeropuertoEscalaIata + ')' : 'Directo' },
  { titulo: 'Clase de cabina', valor: ({ tarifa }) => etiquetaCabina(claveCabina(tarifa)) },
  { titulo: 'Tarifa', valor: ({ tarifa }) => tarifa.pack.nombre },
  { titulo: 'Equipaje incluido', valor: ({ tarifa }) => equipaje(tarifa.pack) },
  { titulo: 'Precio total', valor: ({ tarifa }) => precioClp(tarifa.precioTotalTarifas) },
] satisfies { titulo: string, valor: (opcion: OpcionVuelo) => string }[]

function ventajas(opcion: OpcionVuelo) {
  const otra = props.opciones.find(o => o.id !== opcion.id)
  if (!otra) return []
  return [
    opcion.tarifa.precioTotalTarifas < otra.tarifa.precioTotalTarifas && 'Más económico',
    opcion.vuelo.duracionTotalMinutos < otra.vuelo.duracionTotalMinutos && 'Más rápido',
  ].filter(Boolean)
}
</script>

<template>
  <div class="encabezado">
    <h1 id="titulo-comparacion">Comparando 2 alternativas</h1>
    <button type="button" class="boton-enlace volver" @click="emit('volver')">
      <IconoBusqueda nombre="flecha" />Volver a resultados
    </button>
  </div>
  <div class="tabla">
    <table aria-labelledby="titulo-comparacion">
      <thead>
        <tr>
          <td></td>
          <th v-for="opcion in opciones" :key="opcion.id" scope="col">
            <div>Vuelo {{ nombreVuelo(opcion.vuelo) }}
              <span v-for="etiqueta in ventajas(opcion)" :key="String(etiqueta)" class="insignia">{{ etiqueta }}</span>
            </div>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="fila in filas" :key="fila.titulo">
          <th scope="row">{{ fila.titulo }}</th>
          <td v-for="opcion in opciones" :key="opcion.id">{{ fila.valor(opcion) }}</td>
        </tr>
      </tbody>
      <tfoot>
        <tr>
          <td></td>
          <td v-for="opcion in opciones" :key="opcion.id">
            <button type="button" class="boton-primario" @click="emit('seleccionar', opcion)">
              Seleccionar este vuelo
            </button>
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>
