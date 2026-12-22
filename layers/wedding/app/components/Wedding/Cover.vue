<script setup lang="ts">
import type { WeddingConfig } from '../../../shared/utils/wedding-types'

// The whole home page in the `cover` layout: the invitation line across the
// band of photos, the couple's announcement if they wrote one, the date and one
// button. What, When and Where take the date's place once a picture stands over
// one of them, unless the couple keep that row on Wedding Details. Below the
// button, where they lived year by year, if they gave it. The names are
// in the header right above it, so here they are only for screen readers and for
// print, which has no header. DESIGN.md › Looks › Layout.
const props = defineProps<{ wedding: WeddingConfig; dateLine: string; closed: boolean }>()
const url = useWeddingUrl()

const reel = computed(() => reelPhotos(props.wedding))
const row = computed(() => homeRowColumns(props.wedding, 'home'))
</script>

<template>
  <section class="flex flex-col">
    <h1 class="sr-only text-5xl text-highlighted print:not-sr-only print:text-center">
      {{ wedding.title }}
    </h1>

    <!-- The photos stand nowhere else on this page, so the band carries their alt text. -->
    <WeddingReel v-if="reel.length" :photos="reel" described>
      <p
        class="wedding-reel-words wedding-display"
        :style="{ '--wedding-line-chars': Math.max(wedding.tagline.length, 12) }"
      >
        <WeddingStoredText field="tagline" :text="wedding.tagline" />
      </p>
    </WeddingReel>
    <div v-else class="wedding-cover-paper">
      <WeddingOrnament size="lg" />
      <p
        class="wedding-cover-words wedding-display"
        :style="{ '--wedding-line-chars': Math.max(wedding.tagline.length, 12) }"
      >
        <WeddingStoredText field="tagline" :text="wedding.tagline" />
      </p>
    </div>

    <p
      v-if="wedding.announcement"
      class="wedding-cover-announcement wedding-display text-primary"
      :style="{ '--wedding-line-chars': Math.max(wedding.announcement.length, 12) }"
    >
      <WeddingStoredText field="announcement" :text="wedding.announcement" />
    </p>

    <WeddingHomeRow v-if="row.length" :columns="row" />

    <div
      class="flex flex-col items-center gap-6 px-4 py-10 text-center sm:gap-8 sm:py-14"
      :class="{ 'sm:pt-10': row.length }"
    >
      <p v-if="!row.length" class="wedding-caps wedding-cover-date text-highlighted uppercase">{{ dateLine }}</p>
      <UButton v-if="!closed" :to="url('/rsvp')" size="xl" class="px-8 uppercase tracking-widest">RSVP</UButton>
      <UButton
        v-else
        :to="`mailto:${wedding.rsvp.contactEmail}`"
        external
        size="xl"
        icon="i-lucide-mail"
      >
        RSVPs have closed · Email us
      </UButton>
    </div>

    <WeddingJourney
      v-if="wedding.journey?.stops.length"
      :journey="wedding.journey"
      :when="dateLine"
    />
  </section>
</template>
