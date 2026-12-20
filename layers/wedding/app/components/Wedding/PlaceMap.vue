<script setup lang="ts">
import type { NumberedItem } from '../../../shared/utils/wedding-map'
import type { WeddingMap, WeddingPosition } from '../../../shared/utils/wedding-types'

// The venue and the numbered places on a drawing of the area, for the Nearby
// and Travel pages. DESIGN.md › The maps. The drawing is our own file,
// coloured here through the theme; nothing on the page contacts a map service.
const props = defineProps<{
  map: WeddingMap
  venue: { name: string; position: WeddingPosition }
  places: NumberedItem[]
}>()

// Pins are a fixed size while the drawing scales, so which of them collide
// depends on its width. One arrangement for phones and one for everything wider.
const layouts = [
  { width: 340, class: 'sm:hidden' },
  { width: 540, class: 'hidden sm:block' },
].map((size) => ({
  ...size,
  ...layoutMap(props.map, props.venue.position, props.places, size.width),
}))
const venueAt = onMap(props.map.bounds, props.venue.position)

const SHAPES: Record<string, string> = {
  green: 'fill-secondary/15',
  water: 'fill-(--ui-border)',
  river: 'fill-none stroke-(--ui-border) stroke-2',
  rail: 'fill-none stroke-(--ui-text-dimmed)/60 stroke-1 [stroke-dasharray:4_3]',
  street: 'fill-none stroke-(--ui-bg-accented) stroke-1',
  road: 'fill-none stroke-(--ui-bg-accented) stroke-2',
  highway: 'fill-none stroke-(--ui-bg-accented) stroke-[4px]',
}

const at = (point: { x: number; y: number }) => ({
  left: `${(point.x * 100).toFixed(2)}%`,
  top: `${(point.y * 100).toFixed(2)}%`,
})
const nameOf = (place: NumberedItem) => `${place.number}, ${place.item.name}`
// Closing the list hands focus back to its pin, which would scroll the page back
// up from the place the guest just chose.
let followed = false
const follow = (close: () => void) => {
  followed = true
  close()
}
const onCloseAutoFocus = (event: Event) => {
  if (followed) event.preventDefault()
  followed = false
}
const PIN =
  // design-check-ignore: pins are laid out at a fixed size, which rem would change
  'absolute flex h-6.5 min-w-6.5 -translate-1/2 items-center justify-center whitespace-nowrap rounded-full border border-(--ui-bg) bg-primary px-1.5 text-[13px] leading-none font-medium tabular-nums text-inverted hover:z-10 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2'
// design-check-ignore: labels on a drawing, laid out at a fixed size like the pins
const NAME = 'map-name absolute -translate-1/2 whitespace-nowrap text-[11px] leading-none'
</script>

<template>
  <figure>
    <div
      class="relative overflow-hidden rounded-md border border-default bg-default"
      :style="{ aspectRatio: `${map.width} / ${map.height}` }"
    >
      <svg
        :viewBox="`0 0 ${map.width} ${map.height}`"
        class="absolute inset-0 size-full"
        aria-hidden="true"
      >
        <use
          v-for="(look, shape) in SHAPES"
          :key="shape"
          :href="`${map.src}#${shape}`"
          :class="look"
        />
      </svg>

      <div v-for="layout in layouts" :key="layout.width" :class="layout.class">
        <span
          v-for="label in layout.labels"
          :key="label.name"
          aria-hidden="true"
          :class="[NAME, label.kind === 'water' ? 'italic text-muted' : 'text-toned']"
          :style="at(label)"
          >{{ label.name }}</span
        >
        <template v-for="marker in layout.markers" :key="marker.places[0]!.id">
          <a
            v-if="marker.places.length === 1"
            :href="`#${marker.places[0]!.id}`"
            :aria-label="nameOf(marker.places[0]!)"
            :class="PIN"
            :style="at(marker)"
            >{{ marker.text }}</a
          >
          <!-- Places too close to tell apart at this size: the pin lists them. -->
          <UPopover v-else :content="{ onCloseAutoFocus }">
            <button
              type="button"
              :aria-label="`${marker.text}: ${marker.places.map(({ item }) => item.name).join('; ')}`"
              class="cursor-pointer"
              :class="PIN"
              :style="at(marker)"
            >
              {{ marker.text }}
            </button>
            <template #content="{ close }">
              <ul class="max-h-72 max-w-72 overflow-y-auto p-2">
                <li v-for="place in marker.places" :key="place.id">
                  <a
                    :href="`#${place.id}`"
                    class="flex min-h-11 items-center gap-2 rounded-sm px-2 text-sm text-highlighted hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary"
                    @click="follow(close)"
                  >
                    <span class="w-5 shrink-0 text-right tabular-nums text-muted">{{
                      place.number
                    }}</span>
                    {{ place.item.name }}
                  </a>
                </li>
              </ul>
            </template>
          </UPopover>
        </template>
      </div>

      <span
        v-if="venueAt"
        class="absolute flex size-8 -translate-1/2 items-center justify-center rounded-full border border-(--ui-bg) bg-inverted text-inverted"
        :style="at(venueAt)"
      >
        <UIcon name="i-lucide-heart" class="size-4" aria-hidden="true" />
        <span class="sr-only">{{ venue.name }}</span>
      </span>
    </div>
    <figcaption class="mt-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-muted">
      <span class="flex items-center gap-1.5">
        <UIcon name="i-lucide-heart" class="size-3.5 shrink-0" aria-hidden="true" />
        {{ venue.name }}. Numbers match the list.
      </span>
      <!-- Both names are required by the data's licenses. -->
      <span>
        <a
          href="https://www.openmaptiles.org/"
          target="_blank"
          rel="noopener"
          class="rounded-sm underline underline-offset-2 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
          >© OpenMapTiles</a
        >, data from
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener"
          class="rounded-sm underline underline-offset-2 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
          >OpenStreetMap</a
        >
      </span>
    </figcaption>
  </figure>
</template>

<style scoped>
/* A halo of paper, so a name stays readable across a road or a river. */
.map-name {
  text-shadow:
    0 0 2px var(--ui-bg),
    0 0 2px var(--ui-bg),
    0 0 4px var(--ui-bg);
}
</style>
