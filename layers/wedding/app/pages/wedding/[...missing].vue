<script setup lang="ts">
// Any address the site doesn't have. Without this a guest with a mistyped or
// old link gets the framework's bare error page, whose way "home" is the host's
// front page rather than the couple's when the wedding is mounted under a path.
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
const url = useWeddingUrl()
const schedule = schedulePage(wedding)

const event = useRequestEvent()
if (event) setResponseStatus(event, 404)

useSeo({
  title: `Page not found · ${wedding.title}`,
  titleMode: 'exact',
  description: `This page is not on ${wedding.title}'s site.`,
  noindex: true,
})
</script>

<template>
  <section class="wedding-column mx-auto max-w-2xl px-4 py-16 sm:px-6">
    <div class="wedding-section-head">
      <WeddingOrnament class="mb-5" />
      <WeddingLabel text="Page not found" />
      <h1 class="mt-3 text-5xl text-highlighted sm:text-6xl">There’s nothing here</h1>
    </div>
    <p class="mt-4 text-lg text-toned">
      The link may be old or mistyped. The home page has the date, the place and how to reply.
    </p>
    <div class="wedding-actions mt-10 flex flex-wrap gap-3">
      <UButton :to="url('/')" size="xl">Go to the home page</UButton>
      <UButton :to="url(schedule.path)" size="xl" color="neutral" variant="outline">{{
        schedule.label
      }}</UButton>
    </div>
  </section>
</template>
