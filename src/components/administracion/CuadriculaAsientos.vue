<script setup lang="ts" generic="T extends DatosAsiento">
import { computed } from 'vue'
import { codigoAsiento, type DatosAsiento } from '../../services/administracion/aeronaves'
import { clasesCabina } from '../../services/administracion/tarifas'

const props = defineProps<{
  seats: readonly T[]
  selectedCodes?: ReadonlySet<string>
  rowSelection?: boolean
  columnSelection?: boolean
  addEmptySeat?: boolean
  disabled?: boolean
}>()
const emit = defineEmits<{
  select: [seat: T]
  'select-row': [seats: T[]]
  'select-column': [seats: T[]]
  'add-seat': [row: number, letter: string]
}>()

const layout = computed(() => {
  const rows = new Map<number, Map<string, T>>()
  const byLetter = new Map<string, T[]>()
  for (const seat of props.seats) {
    if (!rows.has(seat.fila)) rows.set(seat.fila, new Map())
    rows.get(seat.fila)?.set(seat.letra, seat)
    if (!byLetter.has(seat.letra)) byLetter.set(seat.letra, [])
    byLetter.get(seat.letra)?.push(seat)
  }
  const letters = [...byLetter.keys()].sort()
  const columns = letters.map(letter => ({ letter, seats: byLetter.get(letter) ?? [] }))
  const seatRows = [...rows].sort(([first], [second]) => first - second).map(([number, seats]) => ({
    number,
    seats: [...seats.values()],
    slots: letters.map(letter => ({ letter, seat: seats.get(letter) })),
  }))
  return { columns, seatRows }
})

function allSelected(seats: readonly T[]) {
  return seats.length > 0 && seats.every(seat => props.selectedCodes?.has(codigoAsiento(seat)))
}
</script>

<template>
  <div class="admin-seat-scroll" role="group" aria-label="Distribución de asientos">
    <div v-if="columnSelection" class="admin-seat-row admin-seat-column-head" role="group" aria-label="Columnas de asientos">
      <span v-if="rowSelection" class="admin-seat-row-spacer" aria-hidden="true"></span>
        <div v-for="column in layout.columns" :key="column.letter" class="admin-seat-slot">
          <button type="button" class="admin-seat admin-seat-column-control"
            :aria-label="'Seleccionar columna ' + column.letter"
            :aria-pressed="allSelected(column.seats)"
            :disabled="disabled || !column.seats.length"
            @click="emit('select-column', column.seats)">{{ column.letter }}</button>
        </div>
    </div>
    <div v-for="row in layout.seatRows" :key="row.number" class="admin-seat-row" role="group" :aria-label="'Fila ' + row.number">
      <button v-if="rowSelection" type="button" class="admin-button compact admin-seat-row-control"
        :aria-label="'Seleccionar fila ' + row.number"
        :aria-pressed="allSelected(row.seats)"
        :disabled="disabled" @click="emit('select-row', row.seats)"><span>{{ row.number }}</span></button>
        <div v-for="slot in row.slots" :key="slot.letter" class="admin-seat-slot">
          <button
            v-if="slot.seat"
            type="button"
            class="admin-seat"
            :class="{ preferred: slot.seat.esPreferente }"
            :aria-pressed="selectedCodes?.has(codigoAsiento(slot.seat)) ?? false"
            :title="clasesCabina[slot.seat.claseCabina] + (slot.seat.esPreferente ? ' · Preferente' : '')"
            :disabled="disabled"
            @click="emit('select', slot.seat)"
          >{{ codigoAsiento(slot.seat) }}</button>
          <button v-else-if="addEmptySeat" type="button" class="admin-seat admin-seat-empty"
            :aria-label="'Agregar asiento ' + row.number + slot.letter" :disabled="disabled"
            @click="emit('add-seat', row.number, slot.letter)">+</button>
          <span v-else class="admin-seat-gap" aria-hidden="true"></span>
        </div>
    </div>
  </div>
</template>
