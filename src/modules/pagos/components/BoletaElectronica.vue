<script setup lang="ts">
import { computed } from 'vue';

export interface TramoItinerario {
  origen: string;
  destino: string;
  fechaHora: string;
  vuelo: string;
  estado: string;
}

export interface ItemDetalleBoleta {
  cantidad: number;
  descripcion: string;
  pasajero: string;
  precioUnitarioCLP: number;
  montoCLP: number;
}

export interface DatosBoleta {
  rutEmisor: string;
  numeroBoleta: number;
  fechaEmision: string;
  horaEmision: string;
  formaEmision: string;
  receptorNombre: string;
  receptorRut: string;
  receptorDireccion: string;
  codigoReserva: string;
  itinerario: TramoItinerario[];
  condicionTarifa: string;
  billeteIata: string;
  items: ItemDetalleBoleta[];
  montoNetoCLP: number;
  ivaCLP: number;
  totalCLP: number;
  formaPago: string;
  ordenFlow: string;
  estadoPago: string;
}

const props = defineProps<{
  boleta: DatosBoleta;
}>();

const formatearNumero = (valor: number): string => {
  return valor.toLocaleString('es-CL');
};

const barrasTimbre = computed<number[]>(() => [
  3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 3, 2, 1, 4, 1, 2,
  3, 1, 2, 1, 3, 2, 4, 1, 2, 1, 3, 2, 1, 3, 1, 2, 4, 2, 1, 3, 1, 2, 3, 2, 1, 4, 1, 2,
]);
</script>
