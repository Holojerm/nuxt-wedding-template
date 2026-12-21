<script setup lang="ts">
// What a guest does after reading the schedule: reply, and save the dates.
// `caps` sets them in the spaced capitals of the `cover` layout's tabs.
defineProps<{ caps?: boolean }>()
const url = useWeddingUrl()
</script>

<template>
  <div class="wedding-actions flex flex-wrap gap-3" :class="{ 'wedding-actions-caps': caps }">
    <UButton :to="url('/rsvp')" size="lg">RSVP</UButton>
    <UButton
      :to="url('/wedding.ics')"
      external
      size="lg"
      color="neutral"
      variant="outline"
      :icon="caps ? undefined : 'i-lucide-calendar-plus'"
    >
      Add to calendar
    </UButton>
  </div>
</template>
