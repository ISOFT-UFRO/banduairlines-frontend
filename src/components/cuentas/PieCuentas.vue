<template>
  <footer class="pie">
    <img class="marca" src="../../assets/cuentas/bandu.png" alt="BanduAirlines">
    <small>
      <img src="../../assets/cuentas/copyright.svg" alt="©">
      2026 BanduAirlines Chile. Universidad de la Frontera, Temuco
    </small>
    <img class="ufro" src="../../assets/cuentas/ufro.png" alt="Universidad de La Frontera">
    <img class="esquina" src="../../assets/cuentas/esquina.svg" alt="">
  </footer>
</template>

<style scoped>
.pie {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 10px;
  box-sizing: border-box;
  background: var(--color-bg-surface);
  padding: 16px 13.8% 16px 14.5%;
}
.marca { width: clamp(128px, 11vw, 180px); aspect-ratio: 229/65; object-fit: cover; }
.ufro { width: clamp(56px, 5.1vw, 67px); aspect-ratio: 89/77; object-fit: cover; margin-left: auto; }
small { display: flex; align-items: center; gap: 5px; font-family: var(--font-family-base); font-weight: var(--font-weight-medium); font-size: var(--font-size-xs); line-height: var(--line-height-normal); color: var(--color-text-muted); }
.esquina { position: absolute; right: -4px; bottom: -9px; }
@media (max-width: 900px) {
  .pie { padding-inline: 5%; }
}
@media (max-width: 650px) {
  .pie { flex-wrap: wrap; justify-content: center; gap: 6px 20px; padding: 10px 32px; }
  .ufro { margin: 0; }
  small { order: 3; flex-basis: 100%; text-align: center; max-width: 320px; }
  .esquina { right: -12px; bottom: -12px; }
}
</style>
