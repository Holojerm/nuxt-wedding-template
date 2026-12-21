<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// Opens the `cover` layout's Details page: one picture, then the venue's name,
// which is the page's heading, and where it is.
defineProps<{ wedding: WeddingConfig }>()
</script>

<template>
  <section aria-labelledby="venue">
    <WeddingTabPhoto tab="details" class="mb-6" />
    <h1
      id="venue"
      class="wedding-fit text-balance text-highlighted"
      :style="{ '--wedding-longest': longestWord(wedding.venue.name) }"
    >
      {{ wedding.venue.name }}
    </h1>
    <p v-if="wedding.venue.address" class="mt-4 text-highlighted">
      <WeddingOutsideLink :href="venueMapsLink(wedding)">{{
        wedding.venue.address
      }}</WeddingOutsideLink>
    </p>
    <p v-if="wedding.venue.url" class="mt-2 text-sm text-muted">
      <WeddingOutsideLink :href="wedding.venue.url">About the venue</WeddingOutsideLink>
    </p>
  </section>
</template>
