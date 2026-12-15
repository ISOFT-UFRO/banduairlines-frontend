# BanduAirlines · Frontend

BanduAirlines es una plataforma web para buscar, reservar, pagar y gestionar pasajes de una aerolínea nacional de bajo costo, desarrollada como proyecto semestral de Ingeniería de Software (ICC712), 2° semestre 2026, en la Universidad de La Frontera.

El cliente web está construido con **Vue 3**, **TypeScript**, **Vue Router 4** y **Vite**.

---

## Puesta en marcha local

### Requisitos previos
- Node.js 20+ y `npm`
- Backend de BanduAirlines ejecutándose (por defecto en `http://localhost:8080`) con los endpoints `/api/v1/...` disponibles.

### Instalación y scripts

```bash
npm ci
npm run dev
```

Scripts disponibles en `package.json`:

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Levanta el servidor de desarrollo de Vite. |
| `npm run lint` | Ejecuta el chequeo de tipos con `vue-tsc -b --noEmit`. |
| `npm run build` | Verifica tipos (`vue-tsc -b`) y genera el bundle de producción en `dist/`. |
| `npm run preview` | Sirve localmente el resultado compilado de `dist/`. |
| `node --test src/test/cuentas/*.mjs` | Ejecuta las pruebas unitarias del módulo de cuentas. |

### Variables de entorno y proxy

En desarrollo, `vite.config.ts` configura un proxy para `/api/v1/busqueda` hacia `VITE_API_URL` (por defecto `http://localhost:8080`). Según el módulo, existen las siguientes variables configurables (por ejemplo en `.env.local`):

- `VITE_API_URL`: URL base del backend usada por `vite.config.ts`, `busqueda`, `checkin` y `tracking`.
- `VITE_API_BASE_URL`: URL base usada por `cuentas` y `reservas`.
- `VITE_CHECKIN_FUENTE`: `'http'` o `'mock'` (por defecto `'mock'`).
- `VITE_TRACKING_FUENTE`: `'http'` o `'mock'` (por defecto `'http'`).

---

## Infraestructura actual del repositorio

Tras la fase de integración (**globalización de contenidos modulares**), el código fuente dejó de estar encapsulado dentro de `src/modules/<modulo>/` y pasó a organizarse por **capa técnica**, manteniendo subcarpetas por dominio de negocio (`administracion`, `busqueda`, `checkin`, `cuentas`, `pagos`, `reportes`, `reservas`, `tracking`).

```text
banduairlines-frontend/
├── public/busqueda/          # Fuentes e imágenes estáticas servidas desde /busqueda/*
├── src/
│   ├── App.vue               # Componente raíz; renderiza <RouterView />
│   ├── main.ts               # Inicializa Vue y registra el router global
│   ├── style.css             # Estilos globales base y tipografía Inter
│   ├── api/                  # Capa de acceso de datos del módulo tracking (http, mock, datosPrueba)
│   ├── assets/               # Recursos gráficos por módulo (administracion, cuentas, reportes)
│   ├── components/           # Componentes Vue agrupados por módulo
│   ├── composables/          # Composables y estado reactivo por módulo (administracion, checkin, cuentas, reservas, tracking)
│   ├── constants/            # Constantes de dominio (busqueda, checkin)
│   ├── core/                 # Espacio reservado para utilidades y componentes transversales de Integración
│   ├── modules/cuentas/      # Documentación residual de cuentas (README-RF5.md, README-RF7.md)
│   ├── router/               # Enrutador global (index.ts) y definiciones de rutas por módulo
│   ├── services/             # Clientes HTTP y servicios por módulo (administracion, busqueda, checkin, cuentas, reportes, reservas)
│   ├── styles/               # Hojas de estilo por módulo (administracion.css, busqueda.css, checkin.css, reserva.css)
│   ├── test/                 # Pruebas unitarias separadas por módulo (cuentas, pagos)
│   ├── types/                # Interfaces y tipos TypeScript por módulo
│   ├── utils/                # Funciones auxiliares y validaciones por módulo
│   └── views/                # Vistas y páginas agrupadas por módulo
├── integracion_stub/         # Stub auxiliar previo a la globalización (referencia legacy a src/modules/tracking)
├── Dockerfile                # Build multi-stage (Node 20 Alpine -> Nginx Alpine)
├── vite.config.ts            # Configuración de Vite y proxy de desarrollo
├── tsconfig.json             # Referencias a tsconfig.app.json y tsconfig.node.json
└── .github/workflows/ci-cd.yml
```

### Módulos integrados

| Módulo | Vistas principales (`src/views/<modulo>/`) | Archivo de rutas (`src/router/<modulo>/`) |
| --- | --- | --- |
| **Búsqueda** | `BusquedaVuelos.vue`, `ResultadosItinerarios.vue`, `admin/` | `src/router/busqueda/routes.ts` |
| **Administración** | `VistaPanel.vue` y `Vista*.vue` (formularios/detalles en `src/components/administracion/`) | `src/router/administracion/routes.ts` + subarchivos `*.ts` |
| **Check-in** | `FormularioView.vue`, `MisReservasView.vue`, `TarjetasView.vue`, `CancelarReservaPage.vue` | `src/router/checkin/routes.ts` |
| **Cuentas** | `*Page.vue` (páginas) y `*View.vue` (subvistas) | `src/router/cuentas/routes.ts` |
| **Pagos** | `RedireccionandoFlowView.vue`, `VolviendoBanduAirlinesView.vue`, `ErrorPagoView.vue`, `BoletaView.vue` | `src/router/pagos/routes.ts` |
| **Reportes** | `ModuloReportesView.vue`, `PanelReportesView.vue`, `ReportesView.vue`, `HistorialReportesView.vue`, `VerReporteView.vue` | `src/router/reportes/routes.js` |
| **Reservas** | `FlujoReservaPage.vue`, `ConfirmacionPage.vue` y vistas de pasos (`*View.vue`) | `src/router/reservas/routes.ts` |
| **Tracking** | `VistaSeguimiento.vue`, `VistaOperaciones.vue` | `src/router/tracking/routes.ts` |

---

## Enrutamiento centralizado

El enrutamiento funciona de forma descentralizada por módulo y se ensambla automáticamente en un único `Router`:

1. Cada módulo define y exporta por defecto su arreglo `RouteRecordRaw[]` en `src/router/<modulo>/routes.ts` (o `routes.js` en `reportes`).
2. En el caso de `administracion`, `src/router/administracion/routes.ts` agrupa automáticamente todos los archivos `*.ts` de su propia carpeta mediante `import.meta.glob(['./*.ts', '!./routes.ts'])` bajo el layout `MarcoAdministracion.vue`.
3. [src/router/index.ts](src/router/index.ts) recolecta todas las rutas con `import.meta.glob('./*/routes.{ts,js}', { eager: true, import: 'default' })`, crea la instancia con `createWebHistory(import.meta.env.BASE_URL)` y la registra en [src/main.ts](src/main.ts).

### Mapa de rutas expuestas

- `/` → Búsqueda de vuelos (`busqueda-vuelos`)
- `/administracion` y subrutas (`/administracion/aeronaves`, `/aeropuertos`, `/rutas`, `/viajes`, `/vuelos`, `/tarifas`, `/tarifas/packs`, `/equipaje`, `/servicios`, `/promociones`, `/configuracion`)
- `/checkin`, `/checkin/formulario`, `/checkin/reservas`, `/checkin/reservas/:codigo/tarjetas`, `/checkin/reservas/:codigo/cancelar`
- `/cuentas/inicio-sesion`, `/cuentas/registro`, `/cuentas/perfil`, `/cuentas/fidelizacion`, `/cuentas/beneficios`, `/cuentas/cambio-correo`, `/cuentas/baja`, `/cuentas/administradores`, `/cuentas/recuperar-contrasena`, `/restablecer-contrasena`
- `/pago/redireccionando`, `/pago/resultado`, `/pago/error`, `/pago/tiempo-agotado`, `/pago/boleta`
- `/reportes`, `/reportes/:codigo`
- `/reserva`, `/reserva/confirmacion`
- `/tracking`, `/tracking/vuelos/:vueloId`, `/admin/tracking`

---

## Reglas de convivencia y flujo de trabajo

1. **Aislamiento entre módulos:** cada equipo mantiene sus archivos dentro de la subcarpeta de su módulo en cada capa (`views/<modulo>`, `components/<modulo>`, `services/<modulo>`, etc.) sin acoplarse directamente a archivos internos de otros módulos.
2. **Archivos raíz y transversales:** los cambios en `src/App.vue`, `src/main.ts`, `src/router/index.ts`, `src/core/`, `vite.config.ts` y `package.json` deben coordinarse con el equipo de Integración.
3. **Flujo de ramas:**
   - No se realizan pushes directos a `develop` ni a `main`.
   - El desarrollo se realiza en ramas `feature/{nombre-modulo}-{funcionalidad}` nacidas desde `develop`.
   - Los Pull Requests hacia `develop` ejecutan el flujo de CI en `.github/workflows/ci-cd.yml` (`npm ci`, `npm run lint`, `npm run build`).
   - En `push` hacia `develop` o `main`, el flujo de CD construye la imagen Docker (`Dockerfile` con `nginx:alpine`) y la publica en `ghcr.io` para despliegue en el VPS.
