<script setup lang="ts">
// Text the couple wrote, with the web addresses in it as links. It is always
// rendered as text, never as HTML.
const props = defineProps<{ text: string }>()
const parts = computed(() => textParts(props.text))
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <WeddingOutsideLink v-if="part.href" :href="part.href" class="wrap-anywhere">{{
      part.text
    }}</WeddingOutsideLink>
    <span v-else>{{ part.text }}</span>
  </template>
</template>
