<script setup lang="ts">
// Private events (a rehearsal dinner, a brunch) are absent on purpose: this
// page is public. Invited guests see them on their RSVP. With the `cover`
// layout this address redirects to Details (app/router.options.ts).
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
const events = computed(() => wedding.events.filter((e) => e.isPublic))

useSeo({
  title: `Schedule · ${wedding.title}`,
  titleMode: 'exact',
  description: `The schedule for ${wedding.title}.`,
  noindex: true,
})
</script>

<template>
  <section class="wedding-column mx-auto max-w-2xl px-4 py-16 sm:px-6">
    <WeddingHeading :level="1" :label="scheduleLabel(wedding)" title="Schedule" />
    <WeddingTabPhoto tab="details" class="mt-8" />
    <p class="mt-4 text-lg text-toned">
      All times are local to {{ wedding.city }}. Invited to something not listed here? It will be on
      your RSVP.
    </p>
    <div class="mt-10 flex flex-col gap-6">
      <WeddingEventCard
        v-for="(event, i) in events"
        :key="event.id"
        :event="event"
        :number="i + 1"
        :time-zone="wedding.timeZone"
      />
    </div>
    <WeddingScheduleActions class="mt-10" />
  </section>
</template>
