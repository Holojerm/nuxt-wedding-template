<script setup lang="ts">
import type { PhotoTab } from '../../../shared/utils/wedding-photo-tabs'

// The picture a couple gave this tab, if any: right under the page's heading,
// in the look's frame, or on the paper when it is a drawing. Its height is
// capped (wedding.css), as it opens the page and is not the page.
// DESIGN.md › Imagery › Tab pictures.
const props = defineProps<{ tab: PhotoTab }>()

const wedding = useWedding()
const photo = computed(() => tabPhoto(wedding, props.tab))
const SIZES = 'lg:100vw xl:100vw xxl:100vw 3xl:640px'
</script>

<template>
  <div
    v-if="photo"
    class="wedding-tab-photo"
    :style="{ '--wedding-photo-shape': (photo.width / photo.height).toFixed(3) }"
  >
    <WeddingDrawing v-if="photo.drawing" :photo="photo" :sizes="SIZES" eager />
    <WeddingPlate v-else :photo="photo" :sizes="SIZES" eager />
  </div>
</template>
