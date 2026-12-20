<script setup lang="ts">
// A section's opening: the look's ornament if it has one, the wall label, and
// the real heading. The layout decides its alignment (wedding.css).
withDefaults(
  defineProps<{ label: string; title: string; number?: number; level?: 1 | 2; id?: string }>(),
  { number: undefined, level: 2, id: undefined },
)
</script>

<template>
  <div class="wedding-section-head">
    <WeddingOrnament class="mb-5" />
    <WeddingLabel :number="number" :text="label" />
    <h1 v-if="level === 1" :id="id" class="mt-3 text-6xl text-highlighted">{{ title }}</h1>
    <h2
      v-else
      :id="id"
      class="wedding-fit mt-3 text-5xl text-highlighted"
      :style="{ '--wedding-longest': longestWord(title) }"
    >
      {{ title }}
    </h2>
  </div>
</template>
