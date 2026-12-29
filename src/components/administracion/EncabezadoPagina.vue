<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <header class="admin-page-header">
    <div>
      <h1>{{ title }}</h1>
    </div>
    <slot />
  </header>
</template>
