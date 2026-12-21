<script setup lang="ts">
// The `cover` layout's one page of facts: the venue, the schedule, and
// everything else its home page leaves out. In the other layouts this address
// redirects to /schedule (app/router.options.ts).
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
const now = useWeddingNow()

useSeo({
  title: `Details · ${wedding.title}`,
  titleMode: 'exact',
  description: `The venue and the weekend's events for ${wedding.title}.`,
  noindex: true,
})

const dateLine = computed(() => (wedding.date ? formatPlainDate(wedding.date) : 'Date to come'))
// The venue's photos can put the schedule a few screens down, so both are one tap from the top.
const sections = computed(() => [
  { id: 'venue', title: 'The venue' },
  { id: 'weekend', title: 'Schedule' },
  ...(wedding.story.length ? [{ id: 'story', title: 'Our story' }] : []),
])
</script>

<template>
  <div>
    <WeddingToday :wedding="wedding" :now="now" />

    <div class="wedding-column mx-auto max-w-2xl px-4 pt-16 pb-14 sm:px-6">
      <WeddingHeading :level="1" :label="dateLine" title="Details" />
      <nav aria-label="On this page" class="mt-6">
        <ul class="flex flex-wrap gap-2">
          <li v-for="section in sections" :key="section.id">
            <a
              :href="`#${section.id}`"
              class="inline-flex min-h-11 items-center rounded-md border border-default px-3.5 py-1.5 text-highlighted hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary"
              >{{ section.title }}</a
            >
          </li>
        </ul>
      </nav>
      <WeddingTabPhoto tab="details" class="mt-10" />
    </div>

    <WeddingVenue :wedding="wedding" :number="1" address />

    <section aria-labelledby="weekend" class="wedding-column mx-auto max-w-2xl px-4 pb-24 sm:px-6">
      <WeddingHeading id="weekend" :number="2" label="The weekend" title="Schedule" />
      <WeddingSchedule :wedding="wedding" />
    </section>

    <WeddingStory v-if="wedding.story.length" :story="wedding.story" :number="3" class="pb-24" />

    <div v-if="wedding.letters?.showOnSite" class="mx-auto max-w-2xl px-4 pb-24 sm:px-6">
      <WeddingLettersCard :url="wedding.letters.url" :opens-on="wedding.letters.opensOn" />
    </div>
  </div>
</template>
