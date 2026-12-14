<script setup lang="ts">
import logoBanduAirlines from '../assets/logo-banduairlines.png'
import logoUfro from '../assets/logo-ufro.png'

/**
 * Pie de página dentro del módulo de Reportes
 * fiel al diseño de Figma mientras Integración implementa `core/`.
 */
</script>

<template>
  <footer class="footer-reportes">
    <div class="footer-reportes__contenido">
      <div class="footer-reportes__marca">
        <img
          :src="logoBanduAirlines"
          alt="BanduAirlines"
          class="footer-reportes__logo"
        />
        <p class="footer-reportes__texto">
          © 2026 BanduAirlines Chile. Universidad de la Frontera, Temuco
        </p>
      </div>

      <img
        :src="logoUfro"
        alt="Universidad de La Frontera"
        class="footer-reportes__ufro"
      />
    </div>

    <div class="footer-reportes__esquina" aria-hidden="true" />
  </footer>
</template>

<style scoped>
.footer-reportes {
  position: relative;
  width: 100%;
  background: #ffffff;
  border-top: 1px solid #f1f3f5;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.03);
  overflow: hidden;
}

.footer-reportes__contenido {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  max-width: 1180px;
  margin: 0 auto;
  padding: 1rem 3rem;
  box-sizing: border-box;
}

.footer-reportes__marca {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.footer-reportes__logo {
  height: 28px;
  width: auto;
  display: block;
  object-fit: contain;
}

.footer-reportes__texto {
  margin: 0;
  font-size: 0.78rem;
  color: #767676;
}

.footer-reportes__ufro {
  height: 58px;
  width: auto;
  display: block;
  object-fit: contain;
}

.footer-reportes__esquina {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 0;
  height: 0;
  border-style: solid;
  border-width: 0 0 38px 38px;
  border-color: transparent transparent #1d4e89 transparent;
}

@media (max-width: 640px) {
  .footer-reportes__contenido {
    flex-direction: column;
    text-align: center;
    padding: 1rem;
  }

  .footer-reportes__marca {
    justify-content: center;
  }
}
</style>
