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
            autoRedirigir: textoQuery(query, 'auto') === 'true',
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
                // Con pagoId (retorno real desde Flow) siempre se continúa hacia la confirmación.
                autoRedirigir: textoQuery(query, 'auto') === 'true' || pagoId !== null,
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
];

export default pagosRoutes;
