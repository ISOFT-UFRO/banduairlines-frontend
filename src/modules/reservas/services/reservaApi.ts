// Punto de entrada de las llamadas a RESERVA desde las pantallas.
// Hoy apunta directo al backend (reservaApiReal); se mantiene como archivo aparte para que las
// pantallas no dependan de dónde salen los datos.

export { reservaApiReal as reservaApi, type ReservaApi } from './reservaApiReal'
