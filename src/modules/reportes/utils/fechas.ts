export function fechaLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
export function semana(fecha: string) {
  const lunes = new Date(`${fecha}T12:00:00`);
  lunes.setDate(lunes.getDate() - (lunes.getDay()+6)%7);
  const domingo = new Date(lunes); domingo.setDate(lunes.getDate()+6);
  return { fechaInicio: fechaLocal(lunes), fechaFin: fechaLocal(domingo) };
}
