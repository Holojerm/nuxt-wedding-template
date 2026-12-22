<script setup lang="ts">
// The landing page answers the four questions guests actually have — when,
// where, what to wear, how to reply — before anything decorative.
// research.md › Key takeaways 8. With the `cover` layout it is only a cover,
// and the answers are one tap away on Details (details.vue).
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
const url = useWeddingUrl()
const venueShown = computed(
  () => platePhotos(wedding).length > 0 || drawingPhotos(wedding).length > 0,
)

useSeo({
  title: wedding.title,
  titleMode: 'exact',
  description: `${wedding.title} are getting married ${atVenue(wedding.venue.name)}.`,
  noindex: true,
})

const main = computed(
  () => wedding.events.find((e) => e.id === 'ceremony') ?? wedding.events.find((e) => e.isPublic),
)
const publicEvents = computed(() => wedding.events.filter((e) => e.isPublic))
const dateLine = computed(() => (wedding.date ? formatPlainDate(wedding.date) : 'Date to come'))
const deadline = computed(() =>
  wedding.rsvp.deadline ? formatPlainDate(wedding.rsvp.deadline) : null,
)

// Day resolution in the wedding's time zone, so server and client agree.
const now = useWeddingNow()
const closed = rsvpClosed(wedding, now)
const daysLeft = rsvpDaysLeft(wedding, now)
// The nudge appears for the last two weeks only; earlier it would just be noise.
const nudge =
  daysLeft === null || daysLeft > 14
    ? null
    : daysLeft === 0
      ? `Today is the last day to reply · by ${deadline.value}`
      : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left to reply · by ${deadline.value}`
</script>

<template>
  <WeddingCover
    v-if="wedding.look.layout === 'cover'"
    :wedding="wedding"
    :date-line="dateLine"
    :closed="closed"
  />
  <div v-else>
    <WeddingToday :wedding="wedding" :now="now" />

    <WeddingHero :wedding="wedding" :date-line="dateLine" :closed="closed" :nudge="nudge" />

    <section aria-labelledby="glance" class="wedding-band border-y border-muted bg-muted">
      <div class="mx-auto max-w-(--ui-container) px-4 py-12 sm:px-6">
        <h2 id="glance" class="sr-only">At a glance</h2>
        <dl class="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt><WeddingLabel text="When" /></dt>
            <dd class="mt-2 text-highlighted">
              {{ dateLine }}
              <span v-if="main" class="block text-muted">
                {{ formatEventTime(main.startsAt, wedding.timeZone) }}
              </span>
            </dd>
          </div>
          <div>
            <dt><WeddingLabel text="Where" /></dt>
            <dd class="mt-2 text-highlighted">
              <WeddingOutsideLink v-if="wedding.venue.url" :href="wedding.venue.url">{{
                wedding.venue.name
              }}</WeddingOutsideLink>
              <template v-else>{{ wedding.venue.name }}</template>
              <WeddingOutsideLink
                v-if="wedding.venue.address"
                :href="venueMapsLink(wedding)"
                class="block text-muted"
                >{{ wedding.venue.address }}</WeddingOutsideLink
              >
            </dd>
          </div>
          <div v-if="main?.dress">
            <dt><WeddingLabel text="Dress" /></dt>
            <dd class="mt-2 text-highlighted">
              {{ main.dress }}
              <NuxtLink
                :to="url('/faq')"
                class="block rounded-sm text-muted underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
              >
                What that means
              </NuxtLink>
            </dd>
          </div>
          <div>
            <dt><WeddingLabel text="Reply" /></dt>
            <dd class="mt-2 text-highlighted">
              <template v-if="deadline">By {{ deadline }}</template>
              <template v-else>When you can</template>
              <NuxtLink
                :to="url('/rsvp')"
                class="block rounded-sm text-muted underline underline-offset-4 hover:text-highlighted focus-visible:ring-2 focus-visible:ring-primary"
              >
                RSVP online
              </NuxtLink>
            </dd>
          </div>
        </dl>
      </div>
    </section>

    <WeddingStory :story="wedding.story" :number="1" class="py-20" />

    <WeddingJourney
      v-if="wedding.journey?.stops.length"
      :journey="wedding.journey"
      :when="dateLine"
      class="pb-20"
    />

    <WeddingVenue v-if="venueShown" :wedding="wedding" :number="2" />

    <section aria-labelledby="weekend" class="wedding-column mx-auto max-w-2xl px-4 pb-24 sm:px-6">
      <WeddingHeading
        id="weekend"
        :number="venueShown ? 3 : 2"
        :label="scheduleLabel(wedding)"
        title="Schedule"
      />
      <div class="mt-8 flex flex-col gap-6">
        <WeddingEventCard
          v-for="event in publicEvents"
          :key="event.id"
          :event="event"
          :time-zone="wedding.timeZone"
        />
      </div>
      <div class="wedding-actions mt-8">
        <UButton
          :to="url('/travel')"
          color="neutral"
          variant="outline"
          trailing-icon="i-lucide-arrow-right"
        >
          Travel and hotels
        </UButton>
      </div>
      <WeddingLettersCard
        v-if="wedding.letters?.showOnSite"
        class="mt-12"
        :url="wedding.letters.url"
        :opens-on="wedding.letters.opensOn"
      />
    </section>
  </div>
</template>
