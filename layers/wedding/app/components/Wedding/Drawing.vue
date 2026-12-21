<script setup lang="ts">
import type { WeddingPhoto } from '../../../shared/utils/wedding-types'

// A drawing set on the page's paper, unframed and in the look's ink, whatever
// its own background (white or transparent) and whatever the paper.
// DESIGN.md › Imagery. `sizes` follows WeddingPlate's rule: a screen on every entry.
withDefaults(defineProps<{ photo: WeddingPhoto; eager?: boolean; sizes?: string }>(), {
  eager: false,
  sizes: 'lg:100vw xl:100vw xxl:100vw 3xl:768px',
})

const wedding = useWedding()
const dark = computed(() => isDarkPaper(wedding.look.palette))
</script>

<template>
  <figure class="mx-auto flex w-full max-w-3xl flex-col items-center gap-3">
    <div class="wedding-drawing" :class="{ 'wedding-drawing-dark': dark }">
      <!-- No onerror: on the server NuxtImg writes an inline one, which a strict CSP blocks. -->
      <NuxtImg
        :onerror="null"
        :src="photo.src"
        :width="photo.width"
        :height="photo.height"
        :sizes="sizes"
        format="auto"
        :alt="photo.alt"
        :loading="eager ? 'eager' : 'lazy'"
        :fetchpriority="eager ? 'high' : 'auto'"
        decoding="async"
        class="block h-auto w-full"
      />
    </div>
    <figcaption v-if="photo.caption || photo.credit" class="flex flex-col items-center gap-1 text-center">
      <span v-if="photo.caption" class="italic text-toned">{{ photo.caption }}</span>
      <WeddingCredit v-if="photo.credit" :credit="photo.credit" />
    </figcaption>
  </figure>
</template>
