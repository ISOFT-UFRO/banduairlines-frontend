import type { RouteLocationNormalized } from 'vue-router';
import { idQuery, textoQuery, urlFlowSegura } from '../../services/pagos/navegacion';

export interface ModuloRouteRecord {
    path: string;
    name: string;
    component: () => Promise<unknown>;
    props?: boolean | Record<string, unknown> | ((ruta: RouteLocationNormalized) => Record<string, unknown>);
}

// Las rutas de Pagos van en singular (/pago/*): el backend redirige a /pago/resultado al volver de Flow.
const pagosRoutes: ModuloRouteRecord[] = [
    {
        path: '/pago/redireccionando',
        name: 'pago-redireccionando',
        component: () => import('../../views/pagos/RedireccionandoFlowView.vue'),
        props: ({ query }) => ({
            autoRedirigir: textoQuery(query, 'auto') !== 'false',
            delayMs: 2000,
            urlFlow: urlFlowSegura(textoQuery(query, 'urlFlow')),
        }),
    },
    {
        path: '/pago/resultado',
        name: 'pago-resultado',
        component: () => import('../../views/pagos/VolviendoBanduAirlinesView.vue'),
        props: ({ query }) => {
            const pagoId = idQuery(query, 'pagoId');
            return {
                autoRedirigir: textoQuery(query, 'auto') !== 'false' || pagoId !== null,
                delayMs: 2000,
                pagoId,
                reservaId: idQuery(query, 'reservaId'),
            };
        },
    },
    {
        path: '/pago/error',
        name: 'pago-error',
        component: () => import('../../views/pagos/ErrorPagoView.vue'),
        props: ({ query }) => ({
            tipo: textoQuery(query, 'tipo') === 'tiempo-agotado' ? 'tiempo-agotado' : 'procesamiento',
            reservaId: idQuery(query, 'reservaId'),
        }),
    },
    {
        path: '/pago/tiempo-agotado',
        name: 'pago-tiempo-agotado',
        component: () => import('../../views/pagos/ErrorPagoView.vue'),
        props: ({ query }) => ({
            tipo: 'tiempo-agotado',
            reservaId: idQuery(query, 'reservaId'),
        }),
    },
    {
        path: '/pago/boleta',
        name: 'pago-boleta',
        component: () => import('../../views/pagos/BoletaView.vue'),
    },
    {
        path: '/pago/simulador-flow',
        name: 'pago-simulador-flow',
        component: () => import('../../views/pagos/FlowMockPagoView.vue'),
    },
    {
        path: '/pago/resumen-mock',
        name: 'pago-resumen-mock',
        component: () => import('../../views/pagos/ResumenCompraMockView.vue'),
    },
    {
        path: '/pago/confirmado-mock',
        name: 'pago-confirmado-mock',
        component: () => import('../../views/pagos/ReservaConfirmadaMockView.vue'),
    },
];

export default pagosRoutes;
