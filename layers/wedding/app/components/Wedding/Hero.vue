<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The top of the home page, arranged by the look's layout. Every layout says the
// same things — names, invitation line, date and place, reply — and keeps the
// date, place and reply after the names, so a look never moves the answers a
// guest came for. `reel` alone says its line first, on the photos above the
// names. DESIGN.md › Looks › Layout.
const props = defineProps<{
  wedding: WeddingConfig
  dateLine: string
  closed: boolean
  nudge: string | null
}>()
const url = useWeddingUrl()

const reel = computed(() => reelPhotos(props.wedding))
// A reel with nothing to show is drawn as the invitation it otherwise sits on.
const layout = computed(() => {
  const chosen = props.wedding.look.layout
  return chosen === 'reel' && !reel.value.length ? 'formal' : chosen
})
const photo = computed(() => heroPhoto(props.wedding))
// The reel's photos appear nowhere else when they are marked for it (`platePhotos`).
const reelOnly = computed(() => reel.value.some((p) => p.reel))
// The script's ampersand reads as a small "e", so a written name says "and".
const amp = computed(() => (props.wedding.look.type === 'handwritten' ? 'and' : '&'))
const longest = computed(() =>
  longestWord(`${props.wedding.couple.first} ${props.wedding.couple.second}`),
)

const FRAME = {
  formal: 'flex flex-col items-center gap-6 py-20 text-center sm:py-28',
  lush: 'flex flex-col items-center gap-6 py-20 text-center sm:py-28',
  spare: 'flex flex-col items-start gap-6 py-16 sm:py-32',
  relaxed: 'grid items-center gap-12 py-12 sm:py-20 md:grid-cols-2',
  // Beneath the band of photos, compact so the band and the reply share the first screen.
  reel: 'flex flex-col items-center gap-4 py-10 text-center sm:gap-5 sm:py-14',
} as const
const CENTERED = new Set(['formal', 'lush', 'reel'])
</script>

<template>
  <div>
    <section :class="{ 'wedding-field': layout === 'lush' }">
      <WeddingReel v-if="layout === 'reel'" :photos="reel" :described="reelOnly">
        <p
          class="wedding-reel-words wedding-display"
          :style="{ '--wedding-line-chars': Math.max(wedding.tagline.length, 12) }"
        >
          <WeddingStoredText field="tagline" :text="wedding.tagline" />
        </p>
      </WeddingReel>
      <div
        class="mx-auto max-w-(--ui-container) px-4 sm:px-6"
        :class="[FRAME[layout], { 'pb-40 sm:pb-56': layout === 'lush' && photo }]"
      >
        <div
          :class="
            layout === 'relaxed' ? 'wedding-names-box flex flex-col items-start gap-6' : 'contents'
          "
        >
          <template v-if="layout !== 'reel'">
            <WeddingOrnament size="lg" />
            <WeddingLabel :text="`${wedding.city} · ${wedding.date?.slice(0, 4) ?? ''}`" />
          </template>

          <h1
            v-if="layout === 'relaxed' || layout === 'reel'"
            class="wedding-names text-6xl leading-none text-highlighted"
            :style="{ '--wedding-longest': longest }"
          >
            {{ wedding.couple.first }}
            <span class="wedding-and italic text-primary">{{ amp }}</span>
            {{ wedding.couple.second }}
          </h1>
          <h1
            v-else-if="layout === 'spare'"
            class="wedding-names text-6xl leading-none text-highlighted sm:text-8xl"
            :style="{ '--wedding-longest': longest }"
          >
            <span class="block">{{ wedding.couple.first }}</span>
            <span class="wedding-and mr-2 text-4xl italic text-primary sm:mr-4 sm:text-5xl"
              >and</span
            >
            {{ wedding.couple.second }}
          </h1>
          <h1
            v-else
            class="wedding-names text-6xl leading-none text-highlighted sm:text-8xl"
            :style="{ '--wedding-longest': longest }"
          >
            {{ wedding.couple.first }}
            <span class="wedding-and block py-2 text-4xl italic text-primary sm:text-5xl">and</span>
            {{ wedding.couple.second }}
          </h1>

          <p v-if="layout !== 'reel'" class="w-full max-w-xl text-lg text-toned">
            <WeddingStoredText field="tagline" :text="wedding.tagline" />
          </p>
          <p class="wedding-caps text-sm uppercase tracking-widest text-highlighted">
            {{ dateLine }} · {{ wedding.venue.name }}
          </p>
          <WeddingCountdown
            v-if="wedding.date"
            :date="wedding.date"
            :time-zone="wedding.timeZone"
          />
          <div
            class="flex flex-wrap gap-3"
            :class="{ 'justify-center': CENTERED.has(layout) }"
          >
            <UButton v-if="!closed" :to="url('/rsvp')" size="xl">RSVP</UButton>
            <UButton
              v-else
              :to="`mailto:${wedding.rsvp.contactEmail}`"
              external
              size="xl"
              icon="i-lucide-mail"
            >
              RSVPs have closed · Email us
            </UButton>
            <UButton
              :to="url('/wedding.ics')"
              external
              size="xl"
              color="neutral"
              variant="outline"
              icon="i-lucide-calendar-plus"
            >
              Add to calendar
            </UButton>
          </div>
          <p
            v-if="nudge && !closed"
            class="wedding-caps text-sm uppercase tracking-widest text-primary"
          >
            {{ nudge }}
          </p>
        </div>

        <WeddingPlate
          v-if="layout === 'relaxed' && photo"
          :photo="photo"
          eager
          sizes="lg:100vw xl:100vw xxl:50vw 3xl:560px"
        />
      </div>
    </section>

    <div
      v-if="layout === 'lush' && photo"
      class="relative z-10 mx-auto -mt-32 max-w-3xl px-4 pb-16 sm:-mt-44 sm:px-6"
    >
      <WeddingPlate :photo="photo" eager />
    </div>
  </div>
</template>
