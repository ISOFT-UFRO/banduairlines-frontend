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
        component: () => import('../../views/pagos/RedireccionandoFlowView.vue'),
    },
    {
        path: '/pago/resultado',
        name: 'pago-resultado',
        component: () => import('../../views/pagos/VolviendoBanduAirlinesView.vue'),
    },
    {
        path: '/pago/error',
        name: 'pago-error',
        component: () => import('../../views/pagos/ErrorPagoView.vue'),
        props: {
            tipo: 'procesamiento',
        },
    },
    {
        path: '/pago/tiempo-agotado',
        name: 'pago-tiempo-agotado',
        component: () => import('../../views/pagos/ErrorPagoView.vue'),
        props: {
            tipo: 'tiempo-agotado',
        },
    },
    {
        path: '/pago/boleta',
        name: 'pago-boleta',
        component: () => import('../../views/pagos/BoletaView.vue'),
    },
];

export default pagosRoutes;