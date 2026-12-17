/** Franjas de horario de salida para filtrar resultados (hora local, [desde, hasta)). */
export const FRANJAS_HORARIAS = [
  { valor: 'madrugada', etiqueta: 'Madrugada (0 a 6 h)', desde: 0, hasta: 6 },
  { valor: 'manana', etiqueta: 'Mañana (6 a 12 h)', desde: 6, hasta: 12 },
  { valor: 'tarde', etiqueta: 'Tarde (12 a 18 h)', desde: 12, hasta: 18 },
  { valor: 'noche', etiqueta: 'Noche (18 a 24 h)', desde: 18, hasta: 24 },
]
