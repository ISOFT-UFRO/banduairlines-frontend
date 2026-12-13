# RF5 · Perfil de pasajero

La ruta /cuentas/perfil está disponible tras iniciar sesión en Cuentas. Permite
editar datos personales, cambiar el correo mediante un código y cambiar la
contraseña. Usa la sesión de RF2; no guarda ni registra credenciales.

El documento existente no se rellena porque el backend no lo devuelve. Para
actualizarlo, completar tipo y número juntos.

Desde la raíz: npm.cmd run lint, npm.cmd run build y
node --test src/modules/cuentas/tests/perfilService.test.mjs.
En el navegador: iniciar sesión en /cuentas/inicio-sesion y pulsar Mi perfil.
Probar los tres formularios con una cuenta de prueba del ambiente de desarrollo.
