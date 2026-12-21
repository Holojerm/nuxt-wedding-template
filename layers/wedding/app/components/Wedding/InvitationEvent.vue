<script setup lang="ts">
import type { WeddingEvent } from '../../../shared/utils/wedding-types'

// One event as an invitation words it: when, what, and the couple's note, down
// the centre line. EventCard.vue is the other layouts' placard.
const props = defineProps<{ event: WeddingEvent }>()

const wedding = useWedding()
// Its place in the whole schedule: the page shows only the public events.
const field = computed(() => `events[${wedding.events.findIndex((e) => e.id === props.event.id)}]`)
const place = computed(() => placeBesideVenue(props.event, wedding.venue))
</script>

<template>
  <article class="flex flex-col items-center">
    <p class="text-sm uppercase tracking-[0.16em] text-highlighted">
      <time :datetime="event.startsAt">{{ formatEventTime(event.startsAt, wedding.timeZone) }}</time>
    </p>
    <h3
      class="wedding-fit wedding-fit-event mt-1 text-highlighted"
      :style="{ '--wedding-longest': longestWord(event.name) }"
    >
      <WeddingStoredText :field="`${field}.name`" :text="event.name" />
    </h3>
    <p v-if="place" class="mt-1 text-sm text-muted">
      <WeddingOutsideLink v-if="place.elsewhere" :href="eventMapsLink(wedding, event)">{{
        place.text
      }}</WeddingOutsideLink>
      <template v-else>{{ place.text }}</template>
    </p>
    <p v-if="event.dress" class="mt-1 text-sm text-muted">Dress: {{ event.dress }}</p>
    <p v-if="event.description" class="mt-2 max-w-md text-balance italic text-toned">
      <WeddingStoredText :field="`${field}.description`" :text="event.description" linked />
    </p>
  </article>
</template>
