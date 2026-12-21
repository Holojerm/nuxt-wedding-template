<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The public events under their heading, as the Schedule page and, in the
// `cover` layout, the Details page show them. Private events (a rehearsal
// dinner, a brunch) are absent on purpose: these pages are public. Invited
// guests see them on their RSVP. `numbered` where the page's sections are not. The
// slot is for the page's picture, under the opening line.
const props = defineProps<{ wedding: WeddingConfig; numbered?: boolean }>()
const url = useWeddingUrl()

const events = computed(() => props.wedding.events.filter((e) => e.isPublic))
</script>

<template>
  <p class="mt-4 text-lg text-toned">
    All times are local to {{ wedding.city }}. Invited to something not listed here? It will be on
    your RSVP.
  </p>
  <slot />
  <div class="mt-10 flex flex-col gap-6">
    <WeddingEventCard
      v-for="(event, i) in events"
      :key="event.id"
      :event="event"
      :number="numbered ? i + 1 : undefined"
      :time-zone="wedding.timeZone"
    />
  </div>
  <div class="wedding-actions mt-10 flex flex-wrap gap-3">
    <UButton :to="url('/rsvp')" size="lg">RSVP</UButton>
    <UButton
      :to="url('/wedding.ics')"
      external
      size="lg"
      color="neutral"
      variant="outline"
      icon="i-lucide-calendar-plus"
    >
      Add to calendar
    </UButton>
  </div>
</template>
