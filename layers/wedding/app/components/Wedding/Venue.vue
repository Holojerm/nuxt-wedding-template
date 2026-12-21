<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The venue with its drawings and photographs: on the home page, or on Details
// in the `cover` layout, which also gives the address the home page's "At a
// glance" carries in the others.
const props = defineProps<{ wedding: WeddingConfig; number: number; address?: boolean }>()

// The layouts that show the first photo at the top, or the reel's, leave the rest to this section.
const photos = computed(() => platePhotos(props.wedding))
// One wide plate, then pairs. With the first photo already up there, an even
// number is all pairs: a wide one would leave a gap at the end.
const wide = computed(() =>
  heroPhoto(props.wedding) && photos.value.length % 2 === 0 ? null : (photos.value[0] ?? null),
)
const paired = computed(() => (wide.value ? photos.value.slice(1) : photos.value))
// Set on the paper above the plates, the same in every layout.
const drawings = computed(() => drawingPhotos(props.wedding))
</script>

<template>
  <section aria-labelledby="venue" class="mx-auto max-w-(--ui-container) px-4 pb-20 sm:px-6">
    <div class="wedding-column-head mx-auto max-w-2xl">
      <WeddingHeading id="venue" :number="number" label="The venue" :title="wedding.venue.name" />
      <p v-if="address && wedding.venue.address" class="mt-4 text-lg">
        <WeddingOutsideLink :href="venueMapsLink(wedding)">{{
          wedding.venue.address
        }}</WeddingOutsideLink>
      </p>
      <p v-if="wedding.venue.url" class="mt-3 text-muted">
        <WeddingOutsideLink :href="wedding.venue.url">About the venue</WeddingOutsideLink>
      </p>
    </div>
    <WeddingDrawing
      v-for="drawing in drawings"
      :key="drawing.src"
      :photo="drawing"
      class="mt-10"
    />
    <div
      v-if="photos.length"
      class="wedding-plates flex flex-col gap-12"
      :class="drawings.length ? 'mt-16' : 'mt-10'"
    >
      <WeddingPlate v-if="wide" :photo="wide" :number="1" />
      <div v-if="paired.length" class="grid items-start gap-12 md:grid-cols-2">
        <WeddingPlate
          v-for="(photo, i) in paired"
          :key="photo.src"
          :photo="photo"
          :number="i + (wide ? 2 : 1)"
          sizes="lg:100vw xl:100vw xxl:50vw 3xl:560px"
        />
      </div>
    </div>
  </section>
</template>
