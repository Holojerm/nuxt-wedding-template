<script setup lang="ts">
// With the `cover` layout this address redirects to Details (app/router.options.ts).
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()

useSeo({
  title: `Schedule · ${wedding.title}`,
  titleMode: 'exact',
  description: `The weekend's events for ${wedding.title}.`,
  noindex: true,
})
</script>

<template>
  <section class="wedding-column mx-auto max-w-2xl px-4 py-16 sm:px-6">
    <WeddingHeading :level="1" label="The weekend" title="Schedule" />
    <WeddingSchedule :wedding="wedding" numbered>
      <WeddingTabPhoto tab="details" class="mt-10" />
    </WeddingSchedule>
  </section>
</template>
