<script setup lang="ts">
// The landing page answers the four questions guests actually have — when,
// where, what to wear, how to reply — before anything decorative.
// research.md › Key takeaways 8.
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
const url = useWeddingUrl()
// The layouts that show the first photo at the top, or the reel's, leave the rest to this page.
const photos = computed(() => platePhotos(wedding))
// One wide plate, then pairs. With the first photo already up there, an even
// number is all pairs: a wide one would leave a gap at the end.
const wide = computed(() =>
  heroPhoto(wedding) && photos.value.length % 2 === 0 ? null : (photos.value[0] ?? null),
)
const paired = computed(() => (wide.value ? photos.value.slice(1) : photos.value))
// Set on the paper above the plates, the same in every layout.
const drawings = computed(() => drawingPhotos(wedding))
const venueShown = computed(() => photos.value.length > 0 || drawings.value.length > 0)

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
  <div>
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

    <section aria-labelledby="story" class="wedding-column mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <WeddingHeading id="story" :number="1" label="The story" title="How we got here" />
      <div class="mt-6 flex flex-col gap-4 text-lg leading-relaxed text-default">
        <p v-for="(paragraph, i) in wedding.story" :key="i">
          <WeddingStoredText :field="`story[${i}]`" :text="paragraph" linked />
        </p>
      </div>
    </section>

    <section
      v-if="venueShown"
      aria-labelledby="venue"
      class="mx-auto max-w-(--ui-container) px-4 pb-20 sm:px-6"
    >
      <div class="wedding-column-head mx-auto max-w-2xl">
        <WeddingHeading id="venue" :number="2" label="The venue" :title="wedding.venue.name" />
        <p v-if="wedding.venue.url" class="mt-3 text-muted">
          <WeddingOutsideLink :href="wedding.venue.url">About the venue</WeddingOutsideLink>
        </p>
      </div>
      <WeddingDrawing
        v-for="drawing in drawings"
        :key="drawing.src"
        :photo="drawing"
        class="mt-10"
      />
      <div
        v-if="photos.length"
        class="wedding-plates flex flex-col gap-12"
        :class="drawings.length ? 'mt-16' : 'mt-10'"
      >
        <WeddingPlate v-if="wide" :photo="wide" :number="1" />
        <div v-if="paired.length" class="grid items-start gap-12 md:grid-cols-2">
          <WeddingPlate
            v-for="(photo, i) in paired"
            :key="photo.src"
            :photo="photo"
            :number="i + (wide ? 2 : 1)"
            sizes="lg:100vw xl:100vw xxl:50vw 3xl:560px"
          />
        </div>
      </div>
    </section>

    <section aria-labelledby="weekend" class="wedding-column mx-auto max-w-2xl px-4 pb-24 sm:px-6">
      <WeddingHeading
        id="weekend"
        :number="venueShown ? 3 : 2"
        label="The weekend"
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
