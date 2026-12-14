export interface ClaseCabinaDisponibilidad {
  vueloId: number
  codigoVuelo: string
  claseCabina: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS'
  capacidadTotal: number
  asientosOcupados: number
  asientosDisponibles: number
  disponible: boolean 
  precioDesde: number | null
  packsDisponibles: string[] 
}
