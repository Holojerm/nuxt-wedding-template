<script setup lang="ts">
import type { WeddingPhoto } from '../../../shared/utils/wedding-types'

// The `reel` layout's photos, in two rows drifting left to right behind the
// names. DESIGN.md › Looks › Layout. The photos are repeated until one copy is
// wider than any screen, then drawn twice, so sliding the track by exactly one
// copy (wedding.css, `wedding-reel`) joins up seamlessly. It moves by CSS alone;
// the button only pauses it (WCAG 2.2.2), and it stands still under reduced motion.
//
// `described`: the photos appear nowhere else on the page, so the first copy
// carries their alt text. Otherwise the plates below do, and the row is hidden
// from screen readers. Repeats are always hidden.
const props = defineProps<{ photos: WeddingPhoto[]; described: boolean }>()

/** Tiles in one copy: at least this many, so the rows outrun a wide screen. */
const MIN_TILES = 12
// Even, so a copy fills whole columns of two and the second copy lines up with the first.
const copies = computed(() => {
  const n = Math.ceil(MIN_TILES / props.photos.length)
  return (n * props.photos.length) % 2 ? n + 1 : n
})
const copy = computed(() => Array.from({ length: copies.value }, () => props.photos).flat())
const tiles = computed(() => [...copy.value, ...copy.value])
const told = (i: number) => props.described && i < props.photos.length

const paused = ref(false)
</script>

<template>
  <div class="wedding-reel-photos absolute inset-0" :data-paused="paused || undefined">
    <ul
      class="wedding-reel-track h-full w-max"
      :style="{ '--wedding-reel-tiles': copy.length }"
      :aria-hidden="described ? undefined : 'true'"
      :aria-label="described ? 'Photos' : undefined"
    >
      <li
        v-for="(photo, i) in tiles"
        :key="i"
        class="wedding-reel-tile"
        :aria-hidden="told(i) ? undefined : 'true'"
      >
        <NuxtImg
          :src="photo.src"
          :width="photo.width"
          :height="photo.height"
          sizes="lg:60vw xl:45vw xxl:30vw 3xl:480px"
          format="auto"
          :alt="told(i) ? photo.alt : ''"
          loading="lazy"
          decoding="async"
          class="size-full object-cover"
        />
      </li>
    </ul>
  </div>
  <UButton
    class="wedding-reel-pause min-touch absolute top-3 right-3 z-20 shadow-sm sm:top-6 sm:right-6"
    color="neutral"
    variant="outline"
    size="lg"
    :icon="paused ? 'i-lucide-play' : 'i-lucide-pause'"
    @click="paused = !paused"
  >
    {{ paused ? 'Play photos' : 'Pause photos' }}
  </UButton>
</template>
