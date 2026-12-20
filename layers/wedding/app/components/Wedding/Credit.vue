<script setup lang="ts">
import type { WeddingPhoto } from '../../../shared/utils/wedding-types'

// The photographer's credit a CC license requires. DESIGN.md › Imagery.
defineProps<{ credit: NonNullable<WeddingPhoto['credit']> }>()
</script>

<template>
  <span class="text-xs text-muted">
    Photo:
    <a
      :href="credit.sourceUrl"
      target="_blank"
      rel="noopener"
      class="rounded-sm underline underline-offset-2 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
      >{{ credit.author }}</a
    >,
    <a
      :href="credit.licenseUrl"
      target="_blank"
      rel="noopener license"
      class="rounded-sm underline underline-offset-2 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
      >{{ credit.license }}</a
    ><template v-if="credit.note">, {{ credit.note }}</template>
  </span>
</template>
