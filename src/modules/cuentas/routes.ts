import RecuperacionContrasenaPage from './pages/RecuperacionContrasenaPage.vue'

export default [
  {
    path: '/cuentas/recuperar-contrasena',
    name: 'cuentas-recuperar-contrasena',
    component: RecuperacionContrasenaPage,
    props: { codigo: null },
  },
  {
    path: '/restablecer-contrasena',
    name: 'cuentas-restablecer-contrasena',
    component: RecuperacionContrasenaPage,
    props: ({ query }: { query: Record<string, unknown> }) => ({
      codigo: typeof query.codigoRecuperacion === 'string' ? query.codigoRecuperacion : '',
    }),
  },
]
