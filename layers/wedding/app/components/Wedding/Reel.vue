<script setup lang="ts">
import type { WeddingPhoto } from '../../../shared/utils/wedding-types'

// The `reel` layout's band: one edge-to-edge row of photos drifting left to
// right, with the slot (the invitation line) laid straight on them. DESIGN.md ›
// Looks › Layout. The photos are repeated until one copy outruns any screen, then
// drawn twice, so sliding the row by exactly one copy (wedding.css,
// `wedding-reel`) joins up seamlessly. It moves by CSS alone; the button only
// pauses it (WCAG 2.2.2), and it stands still under reduced motion. One photo
// stands still across the whole band.
//
// `described`: the photos appear nowhere else on the page, so the first copy
// carries their alt text. Otherwise the plates below do, and the row is hidden
// from screen readers. Repeats are always hidden.
const props = defineProps<{ photos: WeddingPhoto[]; described: boolean }>()

// Each tile's shape is known before its photo loads, so nothing shifts.
const pass = computed(() => reelPass(props.photos))
const moving = computed(() => pass.value.moving)
const tiles = computed(() =>
  moving.value ? [...pass.value.tiles, ...pass.value.tiles] : pass.value.tiles,
)
const told = (i: number) => props.described && i < props.photos.length

const paused = ref(false)
</script>

<template>
  <div
    class="wedding-reel relative isolate overflow-hidden"
    :data-paused="paused || undefined"
    :data-still="moving ? undefined : true"
  >
    <ul
      class="wedding-reel-track"
      :style="{ '--wedding-reel-span': pass.span }"
      :aria-hidden="described ? undefined : 'true'"
      :aria-label="described ? 'Photos' : undefined"
    >
      <li
        v-for="({ photo, shape }, i) in tiles"
        :key="i"
        class="wedding-reel-tile"
        :style="moving ? { aspectRatio: shape } : undefined"
        :aria-hidden="told(i) ? undefined : 'true'"
      >
        <!-- No onerror: on the server NuxtImg writes an inline one, which a strict CSP blocks. -->
        <NuxtImg
          :onerror="null"
          :src="photo.src"
          :width="photo.width"
          :height="photo.height"
          :sizes="moving ? 'lg:50vw xl:40vw xxl:30vw 3xl:640px' : '100vw'"
          format="auto"
          :alt="told(i) ? photo.alt : ''"
          :loading="i < 4 ? 'eager' : 'lazy'"
          decoding="async"
          class="size-full object-cover"
        />
      </li>
    </ul>
    <div class="wedding-reel-line">
      <slot />
    </div>
    <UButton
      v-if="moving"
      class="wedding-reel-pause min-touch absolute right-3 bottom-3 z-20 justify-center sm:right-5 sm:bottom-5"
      color="neutral"
      variant="outline"
      size="sm"
      :icon="paused ? 'i-lucide-play' : 'i-lucide-pause'"
      :aria-label="paused ? 'Play photos' : 'Pause photos'"
      @click="paused = !paused"
    />
  </div>
</template>
