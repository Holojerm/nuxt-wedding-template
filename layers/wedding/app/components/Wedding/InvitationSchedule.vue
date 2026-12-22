<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The public events of the `cover` layout's Details page, each day named once.
// The line at the end is on every site, private events or not: shown only where
// there are some, it would tell the guests who are not invited to them.
// `titled` prints the heading, which is otherwise only for screen readers.
// The `ribbon` ornament draws its frame around all of it, heading included.
const props = defineProps<{ wedding: WeddingConfig; titled?: boolean }>()
const days = computed(() => scheduleDays(props.wedding))
const ribboned = computed(() => props.wedding.look.ornament === 'ribbon')
</script>

<template>
  <section aria-labelledby="weekend" :class="{ 'wedding-ribboned': ribboned }">
    <WeddingRibbonFrame v-if="ribboned" />
    <h2
      id="weekend"
      :class="titled ? 'wedding-schedule-title mb-8 text-highlighted' : 'sr-only'"
    >
      Schedule
    </h2>
    <div class="flex flex-col gap-14">
      <div
        v-for="day in days"
        :key="day.date"
        role="group"
        :aria-labelledby="`day-${day.date}`"
        class="flex flex-col gap-9"
      >
        <p :id="`day-${day.date}`" class="text-sm uppercase tracking-[0.18em] text-secondary">
          {{ day.label }}
        </p>
        <WeddingInvitationEvent v-for="event in day.events" :key="event.id" :event="event" />
      </div>
    </div>
    <WeddingScheduleActions caps class="mt-12 justify-center" />
    <p class="mt-8 text-sm text-balance text-muted">
      Invited to something not listed here? It will be on your RSVP.
    </p>
  </section>
</template>
