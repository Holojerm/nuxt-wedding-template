<script setup lang="ts">
import type { NumberedItem } from '../../../shared/utils/wedding-map'

// The captions and credits of a page's place photos, set once at its foot: a
// credit under each thumbnail would be a wall of text again. Renders nothing
// when no photo has either. DESIGN.md › Imagery.
const props = defineProps<{ places: NumberedItem[] }>()
const wedding = useWedding()
const notes = props.places.flatMap(({ item, id }) => {
  const photo = placePhoto(wedding, item.photo)
  return photo && (photo.credit || photo.caption) ? [{ id, name: item.name, photo }] : []
})
</script>

<template>
  <section v-if="notes.length" aria-labelledby="photo-notes" class="border-t border-muted">
    <div class="mx-auto max-w-(--ui-container) px-4 py-10 sm:px-6">
      <h2 id="photo-notes" class="text-2xl text-highlighted">About the photos</h2>
      <ul class="mt-3 grid gap-x-12 gap-y-2 text-sm text-muted md:grid-cols-2">
        <li v-for="{ id, name, photo } in notes" :key="id" class="wrap-anywhere">
          <span class="text-default">{{ name }}.</span>{{ ' ' }}
          <WeddingText :text="photo.caption" />{{ ' ' }}
          <WeddingCredit v-if="photo.credit" :credit="photo.credit" />
        </li>
      </ul>
    </div>
  </section>
</template>
