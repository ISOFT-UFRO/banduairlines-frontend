import type { RouteRecordRaw } from 'vue-router';

const routes: RouteRecordRaw[] = [
    {
        path: '/pagos/redireccionando',
        name: 'pagos-redireccionando-flow',
        component: () => import('./views/RedireccionandoFlowView.vue'),
        props: (route) => ({
            urlFlow: typeof route.query.urlFlow === 'string' ? route.query.urlFlow : '',
            autoRedirigir: route.query.auto === 'true',
        }),
    },
    {
        path: '/pago/resultado',
        name: 'pagos-retorno',
        component: () => import('./views/VolviendoBanduAirlinesView.vue'),
        props: (route) => ({
            autoRedirigir: route.query.auto === 'true',
        }),
    },
    {
        path: '/pagos/error',
        name: 'pagos-error',
        component: () => import('./views/ErrorPagoView.vue'),
        props: (route) => ({
            tipo: route.query.tipo === 'tiempo-agotado' ? 'tiempo-agotado' : 'procesamiento',
        }),
    },
    {
        path: '/pagos/boleta',
        name: 'pagos-boleta',
        component: () => import('./views/BoletaView.vue'),
    },
];

export default routes;