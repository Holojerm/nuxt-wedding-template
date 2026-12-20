<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The top of the home page, arranged by the look's layout. Every layout says the
// same things in the same order — names, invitation line, date and place, reply —
// so a look never moves the answers a guest came for. DESIGN.md › Looks › Layout.
const props = defineProps<{
  wedding: WeddingConfig
  dateLine: string
  closed: boolean
  nudge: string | null
}>()
const url = useWeddingUrl()

const layout = computed(() => props.wedding.look.layout)
const photo = computed(() => heroPhoto(props.wedding))
const longest = computed(() =>
  Math.max(
    ...`${props.wedding.couple.first} ${props.wedding.couple.second}`
      .split(/\s+/)
      .map((word) => word.length),
  ),
)
// The two original looks keep the sizes they were published with.
const fitted = computed(
  () => layout.value !== 'formal' || !['bookish', 'stationery'].includes(props.wedding.look.type),
)

const FRAME = {
  formal: 'flex flex-col items-center gap-6 py-20 text-center sm:py-28',
  lush: 'flex flex-col items-center gap-6 py-20 text-center sm:py-28',
  spare: 'flex flex-col items-start gap-6 py-16 sm:py-32',
  relaxed: 'grid items-center gap-12 py-12 sm:py-20 md:grid-cols-2',
} as const
</script>

<template>
  <div>
    <section :class="{ 'wedding-field': layout === 'lush' }">
      <div
        class="mx-auto max-w-(--ui-container) px-4 sm:px-6"
        :class="[FRAME[layout], { 'pb-40 sm:pb-56': layout === 'lush' && photo }]"
      >
        <div :class="layout === 'relaxed' ? 'wedding-names-box flex flex-col items-start gap-6' : 'contents'">
          <WeddingOrnament size="lg" />
          <WeddingLabel :text="`${wedding.city} · ${wedding.date?.slice(0, 4) ?? ''}`" />

          <h1
            v-if="layout === 'relaxed'"
            class="wedding-names text-6xl leading-none text-highlighted"
            :style="{ '--wedding-longest': longest }"
          >
            {{ wedding.couple.first }}
            <span class="wedding-and italic text-primary">&amp;</span>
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
            class="text-6xl leading-none text-highlighted sm:text-8xl"
            :class="{ 'wedding-names': fitted }"
            :style="fitted ? { '--wedding-longest': longest } : undefined"
          >
            {{ wedding.couple.first }}
            <span class="wedding-and block py-2 text-4xl italic text-primary sm:text-5xl">and</span>
            {{ wedding.couple.second }}
          </h1>

          <p class="max-w-xl text-lg text-toned">{{ wedding.tagline }}</p>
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
            :class="{ 'justify-center': layout === 'formal' || layout === 'lush' }"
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
