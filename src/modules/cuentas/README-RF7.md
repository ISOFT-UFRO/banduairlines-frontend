# RF7 · Programa de viajero frecuente

Tras iniciar sesión como PASAJERO, abrir Viajero frecuente (/cuentas/fidelizacion).
Usa la sesión de RF2. El servidor calcula puntos, millas, nivel, multiplicador,
progreso y beneficios; la UI presenta esos datos junto al historial paginado.
No ofrece el catálogo completo ni el canje (RF8/RF11).

Desde la raíz: npm.cmd run lint, npm.cmd run build y
node --test src/modules/cuentas/tests/fidelizacionResumen.test.mjs.
En desarrollo, probar con una cuenta de prueba de pasajero con más de 20
movimientos y verificar que administradores no vean ni abran la vista.
