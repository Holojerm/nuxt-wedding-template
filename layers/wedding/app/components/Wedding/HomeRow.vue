<script setup lang="ts">
import type { HomeRowColumn } from '../../../shared/utils/wedding-home-row'

// The `cover` layout's What, When and Where, on its home page or at the top of Wedding Details: a
// picture the couple placed, a word in the display face, and two lines made from the wedding's
// facts. DESIGN.md › Looks › Layout.
defineProps<{ columns: HomeRowColumn[] }>()

const wedding = useWedding()
const dark = isDarkPaper(wedding.look.palette)

/**
 * A picture's width as a share of the row's height limit: a tall one stands at the limit, and a
 * wide one is lower, so all three cover about as much paper.
 */
const share = ({ width, height }: { width: number; height: number }) =>
  Math.min(width / height, Math.sqrt(width / height)).toFixed(3)

/** The "&"s apart from the words, as `engraved` draws them in the script's shape. */
const pieces = (text: string) => text.split(/(&)/).filter(Boolean)
</script>

<template>
  <section aria-label="What, when and where" class="wedding-home-row">
    <div v-for="{ slot, word, label, line, photo } in columns" :key="slot" class="wedding-home-row-column">
      <div
        v-if="photo"
        class="wedding-home-row-picture"
        :class="{ 'wedding-drawing': photo.drawing, 'wedding-drawing-dark': photo.drawing && dark }"
        :style="{ '--wedding-picture-share': share(photo) }"
      >
        <!-- No onerror: on the server NuxtImg writes an inline one, which a strict CSP blocks. -->
        <NuxtImg
          :onerror="null"
          :src="photo.src"
          :width="photo.width"
          :height="photo.height"
          sizes="lg:360px"
          format="auto"
          :alt="photo.alt"
          loading="eager"
          decoding="async"
          class="block h-auto w-full"
        />
      </div>
      <h2 class="wedding-home-row-word text-primary">{{ word }}</h2>
      <p v-if="label" class="wedding-home-row-label text-highlighted uppercase">
        <span v-for="(piece, i) in pieces(label)" :key="i" :class="{ 'wedding-body-and': piece === '&' }">{{ piece }}</span>
      </p>
      <p v-if="line" class="wedding-home-row-line text-highlighted">
        <span v-for="(piece, i) in pieces(line)" :key="i" :class="{ 'wedding-body-and': piece === '&' }">{{ piece }}</span>
      </p>
      <p v-if="photo?.credit" class="wedding-home-row-credit">
        <WeddingCredit :credit="photo.credit" />
      </p>
    </div>
  </section>
</template>
