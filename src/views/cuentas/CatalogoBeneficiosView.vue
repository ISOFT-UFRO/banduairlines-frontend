<script setup lang="ts">
import BeneficioCard from '../../components/cuentas/BeneficioCard.vue'

import type {
  Beneficio,
  EstadoCatalogo
} from '../../types/cuentas/beneficio'

defineProps<{
  beneficios: Beneficio[]
  estado: EstadoCatalogo
  mensajeError: string
}>()

const emit = defineEmits<{
  reintentar: []
  iniciarSesion: []
  seleccionar: [beneficio: Beneficio]
}>()
</script>

<template>
  <main class="catalogo">
    <div class="contenedor">
      <header class="encabezado">
        <span class="etiqueta">
          BANDUAIRLINES
        </span>

        <h1
  id="catalogo-beneficios-titulo"
  tabindex="-1"
>
  Catálogo de beneficios
</h1>

        <p class="subtitulo">
          Consulta las recompensas disponibles
          de nuestro programa de fidelización.
        </p>
      </header>

      <section
        v-if="estado === 'sin-sesion'"
        class="panel-estado"
        role="status"
      >
        <h2>Inicia sesión para continuar</h2>

        <p>
          Necesitas iniciar sesión como pasajero
          para consultar tus beneficios.
        </p>

        <button
          type="button"
          class="boton-principal"
          @click="emit('iniciarSesion')"
        >
          Iniciar sesión
        </button>
      </section>

      <section
        v-else-if="estado === 'sin-permiso'"
        class="panel-estado"
        role="alert"
      >
        <h2>Acceso no autorizado</h2>

        <p>
          El catálogo de fidelización está
          disponible únicamente para pasajeros.
        </p>
      </section>

      <section
        v-else-if="estado === 'cargando'"
        class="panel-estado"
        role="status"
        aria-live="polite"
      >
        <h2>Cargando beneficios...</h2>

        <p>
          Estamos consultando las recompensas
          disponibles.
        </p>
      </section>

      <section
        v-else-if="estado === 'error'"
        class="panel-estado"
        role="alert"
      >
        <h2>No se pudo cargar el catálogo</h2>

        <p>{{ mensajeError }}</p>

        <button
          type="button"
          class="boton-principal"
          @click="emit('reintentar')"
        >
          Reintentar
        </button>
      </section>

      <section
        v-else-if="beneficios.length === 0"
        class="panel-estado"
        role="status"
      >
        <h2>Sin beneficios disponibles</h2>

        <p>
          Actualmente no hay beneficios
          para mostrar en el catálogo.
        </p>

        <button
          type="button"
          class="boton-principal"
          @click="emit('reintentar')"
        >
          Actualizar catálogo
        </button>
      </section>

      <section
        v-else
        class="seccion-beneficios"
        aria-label="Beneficios de fidelización"
      >
        <div class="barra-beneficios">
          <div>
            <h2>Beneficios del programa</h2>

            <p>
              Explora las recompensas y consulta
              sus requisitos de canje.
            </p>
          </div>

          <button
            type="button"
            class="boton-secundario"
            @click="emit('reintentar')"
          >
            Actualizar
          </button>
        </div>

        <div class="grid-beneficios">
          <BeneficioCard
            v-for="beneficio in beneficios"
            :key="beneficio.idBeneficio"
            :beneficio="beneficio"
            @seleccionar="emit('seleccionar', beneficio)"
          />
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.catalogo {
  min-height: calc(100vh - 56px);
  padding: 40px 24px 70px;
  box-sizing: border-box;
  background: var(--color-bg-muted);
  color: var(--color-text-primary);
  font-family: var(--font-family-base);
}

.contenedor {
  max-width: 950px;
  width: 100%;
  margin: 0 auto;
}

.encabezado {
  margin-bottom: 28px;
}

.etiqueta {
  display: inline-block;
  color: var(--color-primary);
  font-size: var(--font-size-2xs);
  font-weight: var(--font-weight-bold);
}

.encabezado h1 {
  margin: 12px 0 8px;
  color: var(--color-text-primary);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
}

.subtitulo {
  margin: 0;
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
}

.panel-estado {
  max-width: 355px;
  margin: 48px auto;
  padding: 30px;
  box-sizing: border-box;
  border-radius: 11px;
  background: var(--color-bg-surface);
}

.panel-estado h2 {
  margin: 0 0 12px;
  color: var(--color-text-primary);
  font-size: var(--font-size-lg);
  line-height: var(--line-height-tight);
}

.panel-estado p {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
}

.barra-beneficios {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 20px;
  padding: 20px;
  margin-bottom: 16px;
  border-radius: 11px;
  background: var(--color-bg-surface);
}

.barra-beneficios h2 {
  margin: 0 0 8px;
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
}

.barra-beneficios p {
  margin: 0;
  font-size: var(--font-size-xs);
}

.grid-beneficios {
  display: grid;
  grid-template-columns:
    repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.boton-principal,
.boton-secundario {
  min-height: 44px;
  padding: 12px 18px;
  border-radius: 6px;
  font-family: inherit;
  font-size: var(--font-size-xs);
  cursor: pointer;
}

.boton-principal {
  width: 100%;
  margin-top: 20px;
  border: none;
  background: var(--color-primary);
  color: var(--color-text-inverse);
}

.boton-secundario {
  border: 1px solid var(--color-primary);
  background: var(--color-bg-surface);
  color: var(--color-primary);
}

.boton-principal:hover {
  background: var(--color-primary-hover);
}

.boton-secundario:hover {
  background: var(--color-primary-soft);
}

button:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 3px;
}

@media (max-width: 850px) {
  .grid-beneficios {
    grid-template-columns:
      repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .catalogo {
    padding: 28px 16px 50px;
  }

  .encabezado h1 {
    font-size: var(--font-size-xl);
  }

  .grid-beneficios {
    grid-template-columns: 1fr;
  }

  .barra-beneficios {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
