<script setup lang="ts">
// Travel: where the venue is, where to stay and how to get there. Laid out like
// the Nearby page (guide.vue) for guests who skim: the venue and a map of the
// places to stay up top, then a band per section. The map, photos and `area` are
// each optional, and most couples start with none of them. DESIGN.md › The
// Travel page.
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
const travel = wedding.travel

useSeo({
  title: `Travel · ${wedding.title}`,
  titleMode: 'exact',
  description: `Getting to the ${wedding.venue.name}, and where to stay.`,
  noindex: true,
})

const stays = numberStays(travel, wedding.travelMap)
const map =
  wedding.travelMap && wedding.venue.position && stays.some((stay) => stay.number)
    ? {
        map: wedding.travelMap,
        venue: { name: wedding.venue.name, position: wedding.venue.position },
        places: stays,
      }
    : null

// In the `cover` layout the title and its picture stand above the columns. In the others the picture
// makes the first column long, so the venue card then goes under the map, not under it.
const opening = Boolean(openingPhoto(wedding, 'travel'))
const wide = opening && wedding.look.layout === 'cover'
const picture = opening && !wide

const count = (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`
// Stays come first, right under the map their pins point to.
const sections = [
  ...(stays.length
    ? [{ id: 'where-to-stay', title: 'Where to stay', label: count(stays.length) }]
    : []),
  ...(travel.gettingThere.length
    ? [{ id: 'getting-there', title: 'Getting there', label: 'To the venue' }]
    : []),
]
const VENUE_MARK =
  'flex size-6 shrink-0 items-center justify-center rounded-full bg-inverted text-inverted'
</script>

<template>
  <div class="pt-10" :class="{ 'sm:pt-16': !wide }">
    <WeddingTabHead
      v-if="wide"
      wide
      tab="travel"
      title="Travel"
      class="mx-auto max-w-(--ui-container) px-4 pb-6 sm:px-6"
    />
    <header
      class="mx-auto grid max-w-(--ui-container) gap-8 px-4 pb-10 sm:px-6"
      :class="{ 'lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-12': map }"
    >
      <div class="max-w-2xl" :class="{ 'lg:row-span-2': map && picture }">
        <WeddingTabHead v-if="!wide" tab="travel" title="Travel" />
        <p v-if="travel.intro" class="text-lg text-toned" :class="{ 'mt-4': !wide }">
          <WeddingStoredText field="travel.intro" :text="travel.intro" linked />
        </p>
        <nav v-if="sections.length > 1" aria-label="On this page" class="mt-6">
          <ul class="flex flex-wrap gap-2">
            <li v-for="section in sections" :key="section.id">
              <a
                :href="`#${section.id}`"
                class="inline-flex min-h-11 items-center gap-2 rounded-md border border-default px-3.5 py-1.5 text-highlighted hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary"
              >
                {{ section.title }}
                <span
                  v-if="section.id === 'where-to-stay'"
                  class="text-sm tabular-nums text-muted"
                  aria-hidden="true"
                  >{{ stays.length }}</span
                >
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div
        class="wedding-card max-w-2xl self-start border-l-2 border-primary bg-elevated px-6 py-5"
        :class="{ 'lg:col-start-2 lg:row-start-2': map && picture }"
      >
        <div class="flex items-center gap-2">
          <!-- The venue's mark on the map, so the card and the heart read as one place. -->
          <span v-if="map" :class="VENUE_MARK" aria-hidden="true">
            <UIcon name="i-lucide-heart" class="size-3.5" />
          </span>
          <WeddingLabel text="The venue" />
        </div>
        <h2 class="mt-2 text-3xl text-highlighted">{{ wedding.venue.name }}</h2>
        <p v-if="wedding.venue.address" class="mt-2">
          <WeddingOutsideLink :href="venueMapsLink(wedding)">{{
            wedding.venue.address
          }}</WeddingOutsideLink>
        </p>
        <div class="mt-4 flex flex-wrap gap-3">
          <UButton :to="venueMapsLink(wedding)" target="_blank" icon="i-lucide-map-pin">
            Open in Maps
          </UButton>
          <UButton
            v-if="wedding.venue.url"
            :to="wedding.venue.url"
            target="_blank"
            color="neutral"
            variant="outline"
            trailing-icon="i-lucide-external-link"
          >
            About the venue
          </UButton>
        </div>
      </div>
      <WeddingPlaceMap
        v-if="map"
        v-bind="map"
        class="lg:col-start-2 lg:row-start-1"
        :class="{ 'lg:row-span-2': !picture }"
      />
    </header>

    <section
      v-for="(section, i) in sections"
      :id="section.id"
      :key="section.id"
      :aria-labelledby="`${section.id}-title`"
      class="border-t border-muted"
      :class="{ 'bg-muted': i % 2 === 0 }"
    >
      <div class="mx-auto max-w-(--ui-container) px-4 pt-10 pb-6 sm:px-6">
        <WeddingLabel :number="i + 1" :text="section.label" />
        <h2 :id="`${section.id}-title`" class="mt-2 text-4xl text-highlighted">
          {{ section.title }}
        </h2>
        <ul v-if="section.id === 'where-to-stay'" class="mt-5 grid gap-x-12 md:grid-cols-2">
          <WeddingPlaceRow
            v-for="stay in stays"
            :key="stay.id"
            :entry="stay"
            :photo="placePhoto(wedding, stay.item.photo)"
            :city="wedding.city"
            link="Book a room"
          />
        </ul>
        <ul v-else class="mt-5 grid gap-x-12 text-lg md:grid-cols-2">
          <li
            v-for="(line, j) in travel.gettingThere"
            :key="j"
            class="border-t border-default pt-4 pb-5"
          >
            <WeddingStoredText :field="`travel.gettingThere[${j}]`" :text="line" linked />
          </li>
        </ul>
      </div>
    </section>

    <WeddingPhotoNotes :places="stays" :class="{ 'bg-muted': sections.length % 2 === 0 }" />
  </div>
</template>
