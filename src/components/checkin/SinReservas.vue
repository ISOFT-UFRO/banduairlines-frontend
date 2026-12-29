<template>
  <section class="vacio">
    <div class="icono" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">
        <path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5V14a2 2 0 0 0 0-4Z" />
      </svg>
    </div>
    <h2 class="titulo">Parece que aún no tienes reservas asociadas</h2>
    <p class="texto">
      Cuando compres un vuelo, tus reservas aparecerán aquí. Puedes buscar tu próximo destino en la
      sección Comprar Vuelos.
    </p>
    <RouterLink :to="{ name: 'checkin-formulario' }" class="enlace">
      ¿Tienes un código de reserva? Búscala aquí
    </RouterLink>
  </section>
</template>

<style scoped>
.vacio {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 24px;
  background: var(--color-bg-surface);
  border-radius: 8px;
  text-align: center;
}

.icono {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: 14px;
  border-radius: 50%;
  background: var(--color-info-border);
  color: var(--color-text-primary);
}

.titulo {
  margin: 0 0 12px;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  letter-spacing: var(--letter-spacing-normal);
  color: var(--color-text-primary);
}

.texto {
  max-width: 410px;
  margin: 0 0 12px;
  font-size: var(--font-size-xs);
  line-height: var(--line-height-normal);
  color: var(--color-text-primary);
}

.enlace {
  font-size: var(--font-size-2xs);
  color: var(--color-primary);
  text-decoration: none;
}

.enlace:hover {
  text-decoration: underline;
}
</style>
