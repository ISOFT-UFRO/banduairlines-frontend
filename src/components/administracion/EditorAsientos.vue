<script setup lang="ts">
import { computed, ref } from 'vue'
import CampoAdministracion from './CampoAdministracion.vue'
import CuadriculaAsientos from './CuadriculaAsientos.vue'
import { contarAsientosPorCabina, codigoAsiento, type DatosAsiento } from '../../services/administracion/aeronaves'
import { crearBorradorAsiento, primeraFilaPlantilla, letrasAsientos, columnasPlantilla } from '../../services/administracion/mapaAsientos'
import { clasesCabina, interpretarClaseCabina } from '../../services/administracion/tarifas'

defineProps<{ aircraftLabel?: string; disabled?: boolean }>()
const seats = defineModel<DatosAsiento[]>({ required: true })
const selected = ref(new Set<string>())
const status = ref('')
const rows = computed(() => {
  const records = new Map<number, DatosAsiento[]>()
  for (const seat of seats.value) {
    if (!records.has(seat.fila)) records.set(seat.fila, [])
    records.get(seat.fila)?.push(seat)
  }
  return records
})
const columns = computed(() => [...new Set(seats.value.map(seat => seat.letra))].sort())
const nextRow = computed(() => rows.value.size
  ? [...rows.value.keys()].reduce((last, row) => Math.max(last, row), 0) + 1
  : primeraFilaPlantilla,
)
const nextColumn = computed(() => letrasAsientos.find(letter => !columns.value.includes(letter)))
const selectedSeats = computed(() => seats.value.filter(seat => selected.value.has(codigoAsiento(seat))))
const counts = computed(() => Array.from(contarAsientosPorCabina(seats.value), ([cabin, total]) => `${clasesCabina[cabin]} ${total}`))
const selectedCabin = computed(() => {
  const cabins = new Set(selectedSeats.value.map(seat => seat.claseCabina))
  return cabins.size === 1 ? selectedSeats.value[0]?.claseCabina : ''
})
const preferred = computed(() => {
  const flags = new Set(selectedSeats.value.map(seat => seat.esPreferente))
  return flags.size === 1 ? String(selectedSeats.value[0]?.esPreferente) : ''
})

function toggleSelection(items: DatosAsiento[]) {
  const codes = items.map(codigoAsiento)
  const next = new Set(selected.value)
  const remove = codes.every(code => next.has(code))
  for (const code of codes) {
    if (remove) next.delete(code)
    else next.add(code)
  }
  selected.value = next
}

function updateSelection(changes: Partial<Pick<DatosAsiento, 'claseCabina' | 'esPreferente'>>) {
  seats.value = seats.value.map(seat => selected.value.has(codigoAsiento(seat)) ? { ...seat, ...changes } : seat)
}

function changeCabin(event: Event) {
  const cabin = interpretarClaseCabina((event.target as HTMLSelectElement).value)
  if (cabin) updateSelection({ claseCabina: cabin })
}

function changePreferred(event: Event) {
  updateSelection({ esPreferente: (event.target as HTMLSelectElement).value === 'true' })
}

function clearSelection() {
  selected.value = new Set()
}

function removeSelection() {
  status.value = `Asientos retirados del borrador: ${selectedSeats.value.length}.`
  seats.value = seats.value.filter(seat => !selected.value.has(codigoAsiento(seat)))
  clearSelection()
}

function seatInRow(row: number, letter: string) {
  const classes = new Set(rows.value.get(row)?.map(seat => seat.claseCabina))
  const cabin = classes.size === 1 ? classes.values().next().value : undefined
  return crearBorradorAsiento(row, letter, cabin)
}

function addRow() {
  const row = nextRow.value
  const letters = columns.value.length ? columns.value : columnasPlantilla
  seats.value = [...seats.value, ...letters.map(letter => crearBorradorAsiento(row, letter))]
  status.value = `Fila ${row} agregada · ${letters.length} asientos.`
}

function addColumn() {
  const letter = nextColumn.value
  if (!letter || !rows.value.size) return
  const additions = [...rows.value.keys()].map(row => seatInRow(row, letter))
  seats.value = [...seats.value, ...additions]
  status.value = `Columna ${letter} agregada · ${additions.length} asientos.`
}

function addSeat(row: number, letter: string) {
  if (rows.value.get(row)?.some(seat => seat.letra === letter)) return
  const seat = seatInRow(row, letter)
  seats.value = [...seats.value, seat]
  status.value = `Asiento ${codigoAsiento(seat)} agregado.`
}

</script>

<template>
  <div class="admin-seating-layout admin-seat-editor" aria-label="Mapa de asientos editable">
    <section class="admin-card admin-seat-map">
      <h2>{{ aircraftLabel || 'Distribución de asientos' }}</h2>
      <p>Selecciona un asiento, un número de fila o una letra de columna.</p>
      <p aria-live="polite"><strong>{{ seats.length }} asientos</strong><template v-if="counts.length"> · {{ counts.join(' · ') }}</template></p>
      <CuadriculaAsientos v-if="seats.length" :seats="seats" :selected-codes="selected"
        :disabled="disabled" row-selection column-selection add-empty-seat
        @select="toggleSelection([$event])" @select-row="toggleSelection" @select-column="toggleSelection" @add-seat="addSeat" />
      <p v-else class="admin-list-note">Usa «Agregar fila» para comenzar un mapa vacío.</p>
    </section>

    <section class="admin-card admin-route-form admin-seat-form">
      <div class="admin-form-intro">
        <h2>Detalle del asiento</h2>
        <p aria-live="polite">Asientos seleccionados: {{ selectedSeats.length }}</p>
      </div>
      <CampoAdministracion label="Clase de cabina" arrow>
        <select :value="selectedCabin" :disabled="disabled || !selectedSeats.length" @change="changeCabin">
          <option value="" disabled>{{ selectedSeats.length ? 'Varias clases' : 'Selecciona asientos' }}</option>
          <option v-for="(label, value) in clasesCabina" :key="value" :value="value">{{ label }}</option>
        </select>
      </CampoAdministracion>
      <CampoAdministracion label="Asiento preferente" arrow>
        <select :value="preferred" :disabled="disabled || !selectedSeats.length" @change="changePreferred">
          <option value="" disabled>{{ selectedSeats.length ? 'Estados distintos' : 'Selecciona asientos' }}</option>
          <option value="false">No</option>
          <option value="true">Sí</option>
        </select>
      </CampoAdministracion>
      <div class="admin-seat-editor-actions">
        <button type="button" class="admin-button compact" aria-label="Deseleccionar asientos"
          :disabled="disabled || !selectedSeats.length" @click="clearSelection">Limpiar</button>
        <button type="button" class="admin-button danger compact" aria-label="Quitar asientos del borrador"
          :disabled="disabled || !selectedSeats.length" @click="removeSelection">Quitar</button>
      </div>

      <h3>Ampliar el mapa</h3>
      <div class="admin-seat-editor-actions">
        <button type="button" class="admin-button compact" :aria-label="'Agregar fila ' + nextRow"
          :disabled="disabled" @click="addRow">+ Fila {{ nextRow }}</button>
        <button type="button" class="admin-button compact" :disabled="disabled || !seats.length || !nextColumn"
          :aria-label="nextColumn ? 'Agregar columna ' + nextColumn : 'Agregar columna'"
          @click="addColumn">+ Columna {{ seats.length ? nextColumn : '' }}</button>
      </div>
      <p v-if="seats.length && !nextColumn" class="admin-list-note">El mapa ya usa las columnas de la A a la Z.</p>
      <p v-if="status" class="admin-list-note" role="status">{{ status }}</p>
      <div v-if="$slots.actions" class="admin-actions"><slot name="actions" /></div>
    </section>
  </div>
</template>
