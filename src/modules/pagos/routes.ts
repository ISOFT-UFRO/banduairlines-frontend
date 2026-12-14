export interface ModuloRouteRecord {
    path: string;
    name: string;
    component: () => Promise<unknown>;
    props?: boolean | Record<string, unknown>;
}

const pagosRoutes: ModuloRouteRecord[] = [
    {
        path: '/pago/redireccionando',
        name: 'pago-redireccionando',
        component: () => import('./views/RedireccionandoFlowView.vue'),
    },
    {
        path: '/pago/resultado',
        name: 'pago-resultado',
        component: () => import('./views/VolviendoBanduAirlinesView.vue'),
    },
    {
        path: '/pago/error',
        name: 'pago-error',
        component: () => import('./views/ErrorPagoView.vue'),
        props: {
            tipo: 'error_procesamiento',
        },
    },
    {
        path: '/pago/tiempo-agotado',
        name: 'pago-tiempo-agotado',
        component: () => import('./views/ErrorPagoView.vue'),
        props: {
            tipo: 'tiempo_agotado',
        },
    },
    {
        path: '/pago/boleta',
        name: 'pago-boleta',
        component: () => import('./views/BoletaView.vue'),
    },
];

export default pagosRoutes;