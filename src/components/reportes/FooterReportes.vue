<script setup lang="ts">
import logoBanduAirlines from '../../assets/reportes/logo-banduairlines.png'
import logoUfro from '../../assets/reportes/logo-ufro.png'
import '../../styles/reportes.css'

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
