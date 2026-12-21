<script setup lang="ts">
// "Nearby": what to do around the venue for guests in town for the weekend.
// Only linked when the wedding's config has a `guide`. Guests skim this page,
// so it opens with the map and a way to each section, and every place is a
// short row. The map, photos and `area` are each optional.
definePageMeta({ layout: 'wedding', colorMode: 'light' })

const wedding = useWedding()
if (!wedding.guide) throw createError({ statusCode: 404, message: 'Not found', fatal: true })
const guide = wedding.guide

useSeo({
  title: `Nearby · ${wedding.title}`,
  titleMode: 'exact',
  description: `Things to do near the ${wedding.venue.name}.`,
  noindex: true,
})

const numbered = numberGuide(guide, wedding.guideMap)
const places = numbered.flat()
const map =
  wedding.guideMap && wedding.venue.position && places.some((place) => place.number)
    ? {
        map: wedding.guideMap,
        venue: { name: wedding.venue.name, position: wedding.venue.position },
        places,
      }
    : null

const sections = guide.sections
  .map((section, i) => ({ title: section.title, id: `section-${i + 1}`, places: numbered[i]! }))
  .filter((section) => section.places.length)

// In the `cover` layout the title and its picture stand above the columns.
const wide = Boolean(openingPhoto(wedding, 'nearby')) && wedding.look.layout === 'cover'

const count = (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`
</script>

<template>
  <div class="pt-10" :class="{ 'sm:pt-16': !wide }">
    <WeddingTabHead
      v-if="wide"
      wide
      tab="nearby"
      title="Nearby"
      class="mx-auto max-w-(--ui-container) px-4 pb-6 sm:px-6"
    />
    <header
      class="mx-auto grid max-w-(--ui-container) gap-8 px-4 pb-10 sm:px-6"
      :class="{ 'lg:grid-cols-2 lg:gap-12': map }"
    >
      <div>
        <WeddingTabHead v-if="!wide" tab="nearby" title="Nearby" />
        <p v-if="guide.intro" class="max-w-2xl text-lg text-toned" :class="{ 'mt-4': !wide }">
          <WeddingStoredText field="guide.intro" :text="guide.intro" />
        </p>
        <nav v-if="sections.length > 1" aria-label="On this page" class="mt-6">
          <ul class="flex flex-wrap gap-2">
            <li v-for="section in sections" :key="section.id">
              <a
                :href="`#${section.id}`"
                class="inline-flex min-h-11 items-center gap-2 rounded-md border border-default px-3.5 py-1.5 text-highlighted hover:bg-elevated focus-visible:ring-2 focus-visible:ring-primary"
              >
                {{ section.title }}
                <span class="text-sm tabular-nums text-muted" aria-hidden="true">{{
                  section.places.length
                }}</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <WeddingPlaceMap v-if="map" v-bind="map" />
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
        <WeddingLabel :number="i + 1" :text="count(section.places.length)" />
        <h2 :id="`${section.id}-title`" class="mt-2 text-4xl text-highlighted">
          {{ section.title }}
        </h2>
        <ul class="mt-5 grid gap-x-12 md:grid-cols-2">
          <WeddingPlaceRow
            v-for="place in section.places"
            :key="place.id"
            :entry="place"
            :photo="placePhoto(wedding, place.item.photo)"
            :city="wedding.city"
          />
        </ul>
      </div>
    </section>

    <WeddingPhotoNotes :places :class="{ 'bg-muted': sections.length % 2 === 0 }" />
  </div>
</template>
