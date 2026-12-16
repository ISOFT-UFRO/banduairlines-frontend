// En desarrollo se usan rutas relativas: el proxy de Vite reenvía /api/v1 al backend y evita CORS.
// En producción, sin variable definida, se usa el mismo origen que sirve la página.
const URL_BACKEND = import.meta.env.DEV
  ? ''
  : (import.meta.env.VITE_API_URL ?? import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')

export const URL_API = `${URL_BACKEND}/api/v1`
