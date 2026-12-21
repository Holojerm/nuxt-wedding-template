<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The way to the venue on the `cover` layout's Details page when What, When and
// Where lead it: "Where" has the name, so this is only the links, on one line.
defineProps<{ wedding: WeddingConfig }>()
</script>

<template>
  <p
    v-if="wedding.venue.address || wedding.venue.url"
    class="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-balance text-muted"
  >
    <WeddingOutsideLink v-if="wedding.venue.address" :href="venueMapsLink(wedding)">{{
      wedding.venue.address
    }}</WeddingOutsideLink>
    <WeddingOutsideLink v-if="wedding.venue.url" :href="wedding.venue.url">About the venue</WeddingOutsideLink>
  </p>
</template>
