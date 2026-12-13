const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

// TarjetaResponseDTO.java (Backend)
export interface TarjetaEmbarque {
  codigo_pnr: string
  ciudad_origen: string
  ciudad_destino: string
  nombre: string
  apellido: string
  pais_origen: string
  pais_destino: string
  codigo_aerolinea: string
  fecha_salida: string // yyyy-MM-dd
  hora_sala: string // HH:mm:ss
  hora_cierre_embarque: string // HH:mm:ss
  puerta: string
  asiento: string | null
  numero_ticket: string
}


export async function listarTarjetas(codigoPnr: string): Promise<TarjetaEmbarque[]> {
  const respuesta = await fetch(
    `${API_URL}/api/v1/checkin/reservas/${encodeURIComponent(codigoPnr)}/tarjetas`,
  )

  if (respuesta.status === 404) {
    //Sin tarjetas
    return []
  }
  if (!respuesta.ok) {
    throw new Error(`Error ${respuesta.status} al listar las tarjetas de embarque`)
  }
  return (await respuesta.json()) as TarjetaEmbarque[]
}
