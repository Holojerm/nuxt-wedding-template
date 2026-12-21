<script setup lang="ts">
import type { PhotoTab } from '../../../shared/utils/wedding-photo-tabs'

// The title of the Travel or Nearby page, and the picture that opens it. Above
// the page's columns in the `cover` layout, where that picture is wide, and at
// the head of the first column in the others.
defineProps<{ tab: PhotoTab; title: string; wide?: boolean }>()
const wedding = useWedding()
</script>

<template>
  <!-- Centred over the picture once that is narrower than the page. -->
  <div :class="{ 'lg:text-center': wide }">
    <WeddingOrnament class="mb-5" :class="{ 'lg:mx-auto': wide }" />
    <WeddingLabel :text="wedding.city" :class="{ 'lg:justify-center': wide }" />
    <h1 class="mt-3 text-6xl text-highlighted">{{ title }}</h1>
    <WeddingTabPhoto :tab="tab" :class="wide ? 'mt-6' : 'mt-8'" />
  </div>
</template>
