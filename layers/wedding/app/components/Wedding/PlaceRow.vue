<script setup lang="ts">
import type { NumberedItem } from '../../../shared/utils/wedding-map'
import type { WeddingPhoto } from '../../../shared/utils/wedding-types'

// One place on the Nearby or Travel page, set to be skimmed: where, name, two
// lines of the note, and the two things a guest does next. "More" holds the rest
// of the note and the address. DESIGN.md › A place.
const props = withDefaults(
  defineProps<{
    entry: NumberedItem
    photo?: WeddingPhoto
    city: string
    /** What its `url` is called: "Website", or "Book a room" for a place to stay. */
    link?: string
  }>(),
  { photo: undefined, link: 'Website' },
)
const item = props.entry.item
const mapHref = placeMapsLink(item, props.city)
// Without an `area`, the address says where it is, in its place.
const addressInLine = !item.area && !!item.address?.trim()

// The map's pin, so it has the pin's size (PlaceMap.vue).
const NUMBER =
  // design-check-ignore: a fixed size, as the pin's is
  'flex h-6.5 min-w-6.5 shrink-0 -translate-y-0.5 items-center justify-center rounded-full bg-primary px-1.5 font-sans text-[13px] leading-none font-medium tracking-normal tabular-nums text-inverted'

// A web address in the hidden part of a note opens it when tabbed to.
const open = ref(false)
const note = ref<HTMLElement | null>(null)
// What two lines hold on a phone, until the browser can say whether it fits.
const overflows = ref((item.note?.length ?? 0) > (props.photo ? 56 : 84))
let observer: ResizeObserver | undefined
onMounted(() => {
  const element = note.value
  if (!element) return
  const measure = () => {
    if (!open.value) overflows.value = element.scrollHeight > element.clientHeight + 1
  }
  observer = new ResizeObserver(measure)
  observer.observe(element)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <li :id="entry.id" class="group flex flex-col border-t border-default pt-4 pb-2">
    <div class="flex gap-4">
      <div class="flex min-w-0 flex-1 flex-col">
        <h3
          class="flex items-baseline gap-2 text-2xl leading-tight text-highlighted group-target:text-primary"
        >
          <span v-if="entry.number" :class="NUMBER"
            ><span class="sr-only">Number </span>{{ entry.number }}</span
          >
          <span class="min-w-0 wrap-anywhere">{{ item.name }}</span>
        </h3>
        <p v-if="item.area" class="mt-1 text-sm text-secondary">{{ item.area }}</p>
        <p v-else-if="addressInLine" class="mt-1 text-sm text-muted">{{ item.address }}</p>
        <p
          v-if="item.note"
          :id="`${entry.id}-note`"
          ref="note"
          class="mt-1 whitespace-pre-line"
          :class="{ 'line-clamp-2': !open }"
          @focusin="open = true"
        >
          <WeddingStoredText :field="`${entry.field}.note`" :text="item.note" linked />
        </p>
        <p v-if="open && item.address && !addressInLine" class="mt-1 text-sm text-muted">
          {{ item.address }}
        </p>
      </div>
      <!-- `width` is twice the size it is shown at; see Plate.vue for `format`. -->
      <!-- No onerror: on the server NuxtImg writes an inline one, which a strict CSP blocks. -->
      <NuxtImg
        v-if="photo"
        :onerror="null"
        :src="photo.src"
        width="288"
        height="288"
        fit="cover"
        format="auto"
        :alt="photo.alt"
        loading="lazy"
        decoding="async"
        class="size-24 shrink-0 rounded-md bg-muted object-cover sm:size-32"
      />
    </div>
    <div class="mt-1 flex flex-wrap gap-x-3 sm:gap-x-5">
      <a
        v-if="mapHref"
        :href="mapHref"
        target="_blank"
        rel="noopener"
        class="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm text-primary underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
      >
        <UIcon name="i-lucide-map-pin" class="size-4 shrink-0" aria-hidden="true" />
        Map<span class="sr-only">: {{ item.name }}</span>
      </a>
      <a
        v-if="item.url"
        :href="item.url"
        target="_blank"
        rel="noopener"
        class="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm text-primary underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
      >
        <UIcon name="i-lucide-external-link" class="size-4 shrink-0" aria-hidden="true" />
        {{ link }}<span class="sr-only">: {{ item.name }}</span>
      </a>
      <button
        v-if="overflows || open || (item.address && !addressInLine)"
        type="button"
        :aria-expanded="open"
        :aria-controls="item.note ? `${entry.id}-note` : undefined"
        class="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-sm text-sm text-muted hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
        @click="open = !open"
      >
        <UIcon
          :name="open ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          class="size-4 shrink-0"
          aria-hidden="true"
        />
        {{ open ? 'Less' : 'More' }}<span class="sr-only"> about {{ item.name }}</span>
      </button>
    </div>
  </li>
</template>
