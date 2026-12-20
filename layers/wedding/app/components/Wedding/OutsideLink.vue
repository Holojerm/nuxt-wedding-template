<script setup lang="ts">
// A text link to another site: a map, a venue, an address someone typed. It
// takes the color of the words around it; pass a class to set another.
defineProps<{ href: string }>()
</script>

<template>
  <a
    :href="href"
    target="_blank"
    rel="noopener"
    class="rounded-sm underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
    ><slot
  /></a>
</template>
