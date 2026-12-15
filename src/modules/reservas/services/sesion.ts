// Punto único donde RESERVA consulta la sesión del usuario.
//
// PROVISIONAL: 
// no definido un estado global de sesión, estas funciones responden "sin sesión"
// y el flujo funciona como invitado. Cuando exista, cambiar

export interface UsuarioSesion {
  idUsuario: number
  nombres: string
  apellidos: string
  correo: string
}

export function obtenerUsuarioSesion(): UsuarioSesion | null {
  return null
}

export function obtenerTokenSesion(): string | null {
  return null
}
